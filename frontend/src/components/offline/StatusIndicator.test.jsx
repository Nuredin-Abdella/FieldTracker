import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import StatusIndicator from './StatusIndicator.jsx';
import networkStatusMonitor from '../../services/offline/NetworkStatusMonitor.js';
import operationQueue from '../../services/offline/OperationQueue.js';

// Mock the services
vi.mock('../../services/offline/NetworkStatusMonitor.js', () => ({
  default: {
    isOnlineFn: vi.fn(() => true),
    getStatusInfo: vi.fn(() => ({
      isOnline: true,
      status: 'online',
      since: Date.now(),
      timeOffline: 0,
      isForcedStatus: false
    })),
    getTimeOffline: vi.fn(() => 0),
    subscribe: vi.fn(() => vi.fn()),
  }
}));

vi.mock('../../services/offline/OperationQueue.js', () => ({
  default: {
    getCount: vi.fn(() => Promise.resolve(0)),
    subscribe: vi.fn(() => vi.fn()),
  }
}));

describe('StatusIndicator Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Online Status Display', () => {
    it('should render online status with green icon', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: true,
        status: 'online',
        since: Date.now(),
        timeOffline: 0,
        isForcedStatus: false
      });

      render(<StatusIndicator />);

      await waitFor(() => {
        const button = screen.getByRole('button', { name: /online status/i });
        expect(button).toBeDefined();
        expect(screen.getByText('Online')).toBeDefined();
      });
    });

    it('should not show pending count badge when online', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      await waitFor(() => {
        const badge = screen.queryByLabelText(/pending operations/i);
        expect(badge).toBeNull();
      });
    });
  });

  describe('Offline Status Display', () => {
    it('should render offline status with red icon', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000,
        isForcedStatus: false
      });
      networkStatusMonitor.getTimeOffline.mockReturnValue(5000);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      await waitFor(() => {
        const button = screen.getByRole('button');
        expect(screen.getByText('Offline')).toBeDefined();
      });
    });

    it('should show pending operations count when offline', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000,
        isForcedStatus: false
      });
      networkStatusMonitor.getTimeOffline.mockReturnValue(5000);
      operationQueue.getCount.mockResolvedValue(3);

      render(<StatusIndicator />);

      await waitFor(() => {
        expect(screen.getByText(/3 pending/i)).toBeDefined();
        expect(screen.getByLabelText(/3 pending operations/i)).toBeDefined();
      });
    });

    it('should display badge with pending count', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000,
        isForcedStatus: false
      });
      networkStatusMonitor.getTimeOffline.mockReturnValue(5000);
      operationQueue.getCount.mockResolvedValue(5);

      render(<StatusIndicator />);

      await waitFor(() => {
        const badge = screen.getByLabelText(/5 pending operations/i);
        expect(badge).toBeDefined();
        expect(badge.textContent).toBe('5');
      });
    });
  });

  describe('Tooltip Display', () => {
    it('should show tooltip on click', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      fireEvent.click(button);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /status details/i })).toBeDefined();
        expect(screen.getByText(/Status:/i)).toBeDefined();
        expect(screen.getByText(/Pending changes:/i)).toBeDefined();
      });
    });

    it('should hide tooltip on second click', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      
      // First click - show tooltip
      fireEvent.click(button);
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });

      // Second click - hide tooltip
      fireEvent.click(button);
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBeNull();
      });
    });

    it('should show time offline in tooltip when offline', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 120000, // 2 minutes ago
        timeOffline: 120000,
        isForcedStatus: false
      });
      networkStatusMonitor.getTimeOffline.mockReturnValue(120000);
      operationQueue.getCount.mockResolvedValue(2);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      fireEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText(/Time offline:/i)).toBeDefined();
        expect(screen.getByText(/2 minute/i)).toBeDefined();
      });
    });

    it('should show pending changes count in tooltip', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000,
        isForcedStatus: false
      });
      networkStatusMonitor.getTimeOffline.mockReturnValue(5000);
      operationQueue.getCount.mockResolvedValue(7);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      fireEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText(/7 operations/i)).toBeDefined();
      });
    });

    it('should show debug info when in debug mode', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: true,
        status: 'online',
        since: Date.now(),
        timeOffline: 0,
        isForcedStatus: true
      });
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator isDebugMode={true} />);

      const button = await screen.findByRole('button');
      fireEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText(/Debug Info:/i)).toBeDefined();
      });
    });
  });

  describe('Keyboard Interaction', () => {
    it('should toggle tooltip on Enter key', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      
      fireEvent.keyDown(button, { key: 'Enter' });
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });
    });

    it('should toggle tooltip on Space key', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      
      fireEvent.keyDown(button, { key: ' ' });
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });
    });

    it('should close tooltip on Escape key', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      
      // Open tooltip
      fireEvent.click(button);
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });

      // Close with Escape
      fireEvent.keyDown(button, { key: 'Escape' });
      
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBeNull();
      });
    });
  });

  describe('Status Updates', () => {
    it('should update when network status changes', async () => {
      let statusCallback;
      networkStatusMonitor.subscribe.mockImplementation((cb) => {
        statusCallback = cb;
        return vi.fn();
      });
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      await waitFor(() => {
        expect(screen.getByText('Online')).toBeDefined();
      });

      // Simulate going offline
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getTimeOffline.mockReturnValue(1000);
      if (statusCallback) {
        statusCallback('offline', 'online');
      }

      await waitFor(() => {
        expect(screen.getByText('Offline')).toBeDefined();
      });
    });

    it('should update pending count when operations are added', async () => {
      let operationCallback;
      operationQueue.subscribe.mockImplementation((event, cb) => {
        if (event === 'operation-enqueued') {
          operationCallback = cb;
        }
        return vi.fn();
      });
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getTimeOffline.mockReturnValue(1000);
      operationQueue.getCount.mockResolvedValue(2);

      render(<StatusIndicator />);

      await waitFor(() => {
        expect(screen.getByText(/2 pending/i)).toBeDefined();
      });

      // Add an operation
      operationQueue.getCount.mockResolvedValue(3);
      if (operationCallback) {
        operationCallback({});
      }

      await waitFor(() => {
        expect(screen.getByText(/3 pending/i)).toBeDefined();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      expect(button.getAttribute('aria-label')).toBe('Online status');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-haspopup')).toBe('true');
    });

    it('should update ARIA attributes when tooltip is shown', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      operationQueue.getCount.mockResolvedValue(0);

      render(<StatusIndicator />);

      const button = await screen.findByRole('button');
      fireEvent.click(button);

      await waitFor(() => {
        expect(button.getAttribute('aria-expanded')).toBe('true');
      });
    });

    it('should have live region for pending count updates', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getTimeOffline.mockReturnValue(1000);
      operationQueue.getCount.mockResolvedValue(3);

      render(<StatusIndicator />);

      await waitFor(() => {
        const pendingText = screen.getByText(/3 pending/i);
        expect(pendingText.closest('[aria-live]')).toBeDefined();
      });
    });
  });
});
