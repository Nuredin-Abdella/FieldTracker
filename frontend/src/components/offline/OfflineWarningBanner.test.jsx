import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OfflineWarningBanner from './OfflineWarningBanner.jsx';
import networkStatusMonitor from '../../services/offline/NetworkStatusMonitor.js';
import operationQueue from '../../services/offline/OperationQueue.js';

// Mock the services
vi.mock('../../services/offline/NetworkStatusMonitor.js', () => {
  const subscribers = [];
  return {
    default: {
      isOnlineFn: vi.fn(() => true),
      getStatusInfo: vi.fn(() => ({
        isOnline: true,
        status: 'online',
        since: Date.now(),
        timeOffline: 0,
        isForcedStatus: false
      })),
      subscribe: vi.fn((callback) => {
        subscribers.push(callback);
        return () => {
          const index = subscribers.indexOf(callback);
          if (index > -1) subscribers.splice(index, 1);
        };
      }),
      _triggerStatusChange: (newStatus) => {
        subscribers.forEach(cb => cb(newStatus));
      },
      _clearSubscribers: () => {
        subscribers.length = 0;
      }
    }
  };
});

vi.mock('../../services/offline/OperationQueue.js', () => {
  const queueSubscribers = {
    'operation-enqueued': [],
    'operation-dequeued': [],
    'operation-completed': []
  };
  
  return {
    default: {
      getCount: vi.fn(async () => 0),
      subscribe: vi.fn((eventName, callback) => {
        if (queueSubscribers[eventName]) {
          queueSubscribers[eventName].push(callback);
        }
        return () => {
          const index = queueSubscribers[eventName]?.indexOf(callback);
          if (index > -1) queueSubscribers[eventName].splice(index, 1);
        };
      }),
      _triggerEvent: async (eventName) => {
        const callbacks = queueSubscribers[eventName] || [];
        for (const cb of callbacks) {
          await cb();
        }
      },
      _clearSubscribers: () => {
        Object.keys(queueSubscribers).forEach(key => {
          queueSubscribers[key].length = 0;
        });
      }
    }
  };
});

describe('OfflineWarningBanner', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();
    networkStatusMonitor._clearSubscribers();
    operationQueue._clearSubscribers();
  });

  describe('Visibility', () => {
    it('should not render when online', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: true,
        status: 'online',
        since: Date.now(),
        timeOffline: 0
      });

      render(<OfflineWarningBanner />);

      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('should render when offline', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      expect(screen.getByRole('alert')).toBeDefined();
      expect(screen.getByText(/You're offline/i)).toBeDefined();
    });

    it('should auto-show when going offline', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: true,
        status: 'online',
        since: Date.now(),
        timeOffline: 0
      });

      render(<OfflineWarningBanner />);

      // Should not be visible initially
      expect(screen.queryByRole('alert')).toBeNull();

      // Go offline
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now(),
        timeOffline: 0
      });
      networkStatusMonitor._triggerStatusChange('offline');

      // Should now be visible
      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeDefined();
      });
    });

    it('should auto-hide when coming back online', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      // Should be visible initially
      expect(screen.getByRole('alert')).toBeDefined();

      // Go online
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: true,
        status: 'online',
        since: Date.now(),
        timeOffline: 0
      });
      networkStatusMonitor._triggerStatusChange('online');

      // Should now be hidden
      await waitFor(() => {
        expect(screen.queryByRole('alert')).toBeNull();
      });
    });
  });

  describe('Dismissal', () => {
    it('should hide banner when dismiss button is clicked', async () => {
      const user = userEvent.setup();
      
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      // Should be visible initially
      expect(screen.getByRole('alert')).toBeDefined();

      // Click dismiss button
      const dismissButton = screen.getByLabelText(/dismiss offline warning/i);
      await user.click(dismissButton);

      // Should now be hidden
      await waitFor(() => {
        expect(screen.queryByRole('alert')).toBeNull();
      });
    });

    it('should support keyboard dismissal with Enter key', async () => {
      const user = userEvent.setup();
      
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      const dismissButton = screen.getByLabelText(/dismiss offline warning/i);
      dismissButton.focus();
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.queryByRole('alert')).toBeNull();
      });
    });

    it('should support keyboard dismissal with Space key', async () => {
      const user = userEvent.setup();
      
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      const dismissButton = screen.getByLabelText(/dismiss offline warning/i);
      dismissButton.focus();
      await user.keyboard(' ');

      await waitFor(() => {
        expect(screen.queryByRole('alert')).toBeNull();
      });
    });

    it('should re-show banner when going offline again after dismissal', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      const { rerender } = render(<OfflineWarningBanner />);

      // Dismiss the banner
      const dismissButton = screen.getByLabelText(/dismiss offline warning/i);
      await userEvent.click(dismissButton);

      await waitFor(() => {
        expect(screen.queryByRole('alert')).toBeNull();
      });

      // Go online
      networkStatusMonitor.isOnlineFn.mockReturnValue(true);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: true,
        status: 'online',
        since: Date.now(),
        timeOffline: 0
      });
      networkStatusMonitor._triggerStatusChange('online');

      await waitFor(() => {
        expect(screen.queryByRole('alert')).toBeNull();
      });

      // Go offline again - should re-show banner
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now(),
        timeOffline: 0
      });
      networkStatusMonitor._triggerStatusChange('offline');

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeDefined();
      });
    });
  });

  describe('Pending Operations Count', () => {
    it('should not display pending count when count is 0', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });
      operationQueue.getCount.mockResolvedValue(0);

      render(<OfflineWarningBanner />);

      expect(screen.queryByText(/pending/i)).toBeNull();
    });

    it('should display pending count when operations are queued', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });
      operationQueue.getCount.mockResolvedValue(3);

      render(<OfflineWarningBanner />);

      await waitFor(() => {
        expect(screen.getByText(/3 pending/i)).toBeDefined();
      });
    });

    it('should update count when operations are enqueued', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });
      
      operationQueue.getCount.mockResolvedValue(1);

      render(<OfflineWarningBanner />);

      await waitFor(() => {
        expect(screen.getByText(/1 pending/i)).toBeDefined();
      });

      // Enqueue new operation
      operationQueue.getCount.mockResolvedValue(2);
      await operationQueue._triggerEvent('operation-enqueued');

      await waitFor(() => {
        expect(screen.getByText(/2 pending/i)).toBeDefined();
      });
    });

    it('should update count when operations are dequeued', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });
      
      operationQueue.getCount.mockResolvedValue(3);

      render(<OfflineWarningBanner />);

      await waitFor(() => {
        expect(screen.getByText(/3 pending/i)).toBeDefined();
      });

      // Dequeue operation
      operationQueue.getCount.mockResolvedValue(2);
      await operationQueue._triggerEvent('operation-dequeued');

      await waitFor(() => {
        expect(screen.getByText(/2 pending/i)).toBeDefined();
      });
    });

    it('should have proper aria-label for pending count', async () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });
      operationQueue.getCount.mockResolvedValue(5);

      render(<OfflineWarningBanner />);

      await waitFor(() => {
        const badge = screen.getByLabelText(/5 pending operations/i);
        expect(badge).toBeDefined();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have role="alert" for screen readers', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      const banner = screen.getByRole('alert');
      expect(banner.getAttribute('aria-live')).toBe('assertive');
      expect(banner.getAttribute('aria-atomic')).toBe('true');
    });

    it('should have accessible dismiss button label', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      expect(screen.getByLabelText(/dismiss offline warning/i)).toBeDefined();
    });

    it('should hide icon from screen readers with aria-hidden', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      const banner = screen.getByRole('alert');
      const svg = banner.querySelector('svg');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('Message Content', () => {
    it('should display correct offline message', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      expect(screen.getByText(/You're offline - changes will sync when back online/i)).toBeDefined();
    });
  });

  describe('Styling', () => {
    it('should have fixed positioning at top', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner />);

      const banner = screen.getByRole('alert');
      
      // Check that inline styles are applied (we can't check computed styles in JSDOM)
      expect(banner.style.position).toBe('fixed');
    });

    it('should apply custom className if provided', () => {
      networkStatusMonitor.isOnlineFn.mockReturnValue(false);
      networkStatusMonitor.getStatusInfo.mockReturnValue({
        isOnline: false,
        status: 'offline',
        since: Date.now() - 5000,
        timeOffline: 5000
      });

      render(<OfflineWarningBanner className="custom-class" />);

      const banner = screen.getByRole('alert');
      expect(banner.className).toContain('offline-warning-banner');
      expect(banner.className).toContain('custom-class');
    });
  });
});
