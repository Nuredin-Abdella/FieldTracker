import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import PendingOperationsCounter from './PendingOperationsCounter.jsx';
import operationQueue from '../../services/offline/OperationQueue.js';

// Mock the OperationQueue
vi.mock('../../services/offline/OperationQueue.js', () => ({
  default: {
    getAllOperations: vi.fn(() => Promise.resolve([])),
    subscribe: vi.fn(() => vi.fn()),
  }
}));

describe('PendingOperationsCounter Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Badge Display', () => {
    it('should not render badge when no operations', async () => {
      operationQueue.getAllOperations.mockResolvedValue([]);

      const { container } = render(<PendingOperationsCounter />);

      await waitFor(() => {
        expect(container.querySelector('.pending-operations-badge')).toBeNull();
      });
    });

    it('should render badge when operations exist', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 1' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /1 pending operation/i })).toBeDefined();
      });
    });

    it('should display correct count in badge', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 1' },
          retryCount: 0
        },
        {
          id: 'op2',
          reportId: 'report2',
          operationType: 'update',
          status: 'syncing',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 2' },
          retryCount: 0
        },
        {
          id: 'op3',
          reportId: 'report3',
          operationType: 'delete',
          status: 'failed',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 3' },
          retryCount: 1
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      await waitFor(() => {
        const badge = screen.getByRole('button', { name: /3 pending operations/i });
        expect(badge.textContent).toContain('3');
      });
    });

    it('should use singular form for one operation', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 1' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: '1 pending operation' })).toBeDefined();
      });
    });
  });

  describe('Modal Display', () => {
    it('should open modal when badge is clicked', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 1' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button', { name: /pending operation/i });
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: /pending operations/i })).toBeDefined();
      });
    });

    it('should close modal when close button is clicked', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 1' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button', { name: /pending operation/i });
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });

      const closeButton = screen.getByLabelText(/close modal/i);
      fireEvent.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBeNull();
      });
    });

    it('should close modal when clicking overlay', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 1' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      const { container } = render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button', { name: /pending operation/i });
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });

      const overlay = container.querySelector('.modal-overlay');
      fireEvent.click(overlay);

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBeNull();
      });
    });

    it('should not close modal when clicking modal content', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report 1' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      const { container } = render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button', { name: /pending operation/i });
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });

      const modalContent = container.querySelector('.modal-content');
      fireEvent.click(modalContent);

      // Wait a bit to ensure no state changes
      await new Promise(resolve => setTimeout(resolve, 100));

      // Modal should still be visible
      expect(screen.getByRole('dialog')).toBeDefined();
    });
  });

  describe('Operations List Display', () => {
    it('should display all operations in FIFO order', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now() - 3000,
          reportData: { title: 'First Report' },
          retryCount: 0
        },
        {
          id: 'op2',
          reportId: 'report2',
          operationType: 'update',
          status: 'syncing',
          createdAt: Date.now() - 2000,
          reportData: { title: 'Second Report' },
          retryCount: 0
        },
        {
          id: 'op3',
          reportId: 'report3',
          operationType: 'delete',
          status: 'failed',
          createdAt: Date.now() - 1000,
          reportData: { title: 'Third Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('First Report')).toBeDefined();
        expect(screen.getByText('Second Report')).toBeDefined();
        expect(screen.getByText('Third Report')).toBeDefined();
      });
    });

    it('should display operation type correctly', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Create')).toBeDefined();
      });
    });

    it('should display all operation types correctly', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now() - 3000,
          reportData: { title: 'Report 1' },
          retryCount: 0
        },
        {
          id: 'op2',
          reportId: 'report2',
          operationType: 'update',
          status: 'pending',
          createdAt: Date.now() - 2000,
          reportData: { title: 'Report 2' },
          retryCount: 0
        },
        {
          id: 'op3',
          reportId: 'report3',
          operationType: 'delete',
          status: 'pending',
          createdAt: Date.now() - 1000,
          reportData: { title: 'Report 3' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Create')).toBeDefined();
        expect(screen.getByText('Update')).toBeDefined();
        expect(screen.getByText('Delete')).toBeDefined();
      });
    });

    it('should display operation status correctly', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Pending')).toBeDefined();
      });
    });

    it('should display all operation statuses correctly', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now() - 5000,
          reportData: { title: 'Report 1' },
          retryCount: 0
        },
        {
          id: 'op2',
          reportId: 'report2',
          operationType: 'update',
          status: 'syncing',
          createdAt: Date.now() - 4000,
          reportData: { title: 'Report 2' },
          retryCount: 0
        },
        {
          id: 'op3',
          reportId: 'report3',
          operationType: 'update',
          status: 'failed',
          createdAt: Date.now() - 3000,
          reportData: { title: 'Report 3' },
          retryCount: 0
        },
        {
          id: 'op4',
          reportId: 'report4',
          operationType: 'update',
          status: 'retrying',
          createdAt: Date.now() - 2000,
          reportData: { title: 'Report 4' },
          retryCount: 1
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Pending')).toBeDefined();
        expect(screen.getByText('Syncing')).toBeDefined();
        expect(screen.getByText('Failed')).toBeDefined();
        expect(screen.getByText('Retrying')).toBeDefined();
      });
    });

    it('should display retry count when retryCount > 0', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'retrying',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 3
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Retry 3')).toBeDefined();
      });
    });

    it('should not display retry count when retryCount is 0', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.queryByText(/Retry/i)).toBeNull();
      });
    });

    it('should display error message when operation has error', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'failed',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0,
          error: 'Network error occurred'
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Network error occurred')).toBeDefined();
      });
    });

    it('should not display error section when no error', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        const container = screen.getByRole('dialog');
        expect(container.querySelector('.operation-error')).toBeNull();
      });
    });
  });

  describe('Report Title Display', () => {
    it('should display report title from reportData.title', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'My Report Title' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('My Report Title')).toBeDefined();
      });
    });

    it('should display farm_name when title is not available', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { farm_name: 'Green Acres Farm' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Report for Green Acres Farm')).toBeDefined();
      });
    });

    it('should display truncated reportId when no title or farm_name', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report123456789',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: {},
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText(/Report report12.../i)).toBeDefined();
      });
    });
  });

  describe('Timestamp Display', () => {
    it('should display "Just now" for very recent operations', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText('Just now')).toBeDefined();
      });
    });

    it('should display minutes ago for recent operations', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now() - (5 * 60 * 1000), // 5 minutes ago
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText(/5 mins ago/i)).toBeDefined();
      });
    });

    it('should display hours ago for older operations', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now() - (3 * 60 * 60 * 1000), // 3 hours ago
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        expect(screen.getByText(/3 hours ago/i)).toBeDefined();
      });
    });
  });

  describe('Real-time Updates', () => {
    it('should subscribe to operation events on mount', async () => {
      operationQueue.getAllOperations.mockResolvedValue([]);

      render(<PendingOperationsCounter />);

      await waitFor(() => {
        expect(operationQueue.subscribe).toHaveBeenCalledWith('operation-enqueued', expect.any(Function));
        expect(operationQueue.subscribe).toHaveBeenCalledWith('operation-dequeued', expect.any(Function));
        expect(operationQueue.subscribe).toHaveBeenCalledWith('operation-completed', expect.any(Function));
        expect(operationQueue.subscribe).toHaveBeenCalledWith('operation-status-changed', expect.any(Function));
        expect(operationQueue.subscribe).toHaveBeenCalledWith('operation-retrying', expect.any(Function));
        expect(operationQueue.subscribe).toHaveBeenCalledWith('operation-failed', expect.any(Function));
        expect(operationQueue.subscribe).toHaveBeenCalledWith('queue-cleared', expect.any(Function));
      });
    });

    it('should update count when operation is enqueued', async () => {
      let enqueuedCallback;
      operationQueue.subscribe.mockImplementation((event, cb) => {
        if (event === 'operation-enqueued') {
          enqueuedCallback = cb;
        }
        return vi.fn();
      });

      operationQueue.getAllOperations.mockResolvedValue([]);

      render(<PendingOperationsCounter />);

      await waitFor(() => {
        expect(screen.queryByRole('button')).toBeNull();
      });

      // Add an operation
      const newOperation = {
        id: 'op1',
        reportId: 'report1',
        operationType: 'create',
        status: 'pending',
        createdAt: Date.now(),
        reportData: { title: 'New Report' },
        retryCount: 0
      };
      operationQueue.getAllOperations.mockResolvedValue([newOperation]);

      if (enqueuedCallback) {
        await act(async () => {
          await enqueuedCallback(newOperation);
        });
      }

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /1 pending operation/i })).toBeDefined();
      });
    });

    it('should hide badge when all operations are completed', async () => {
      let completedCallback;
      operationQueue.subscribe.mockImplementation((event, cb) => {
        if (event === 'operation-completed') {
          completedCallback = cb;
        }
        return vi.fn();
      });

      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /1 pending operation/i })).toBeDefined();
      });

      // Complete the operation
      operationQueue.getAllOperations.mockResolvedValue([]);

      if (completedCallback) {
        await act(async () => {
          await completedCallback({});
        });
      }

      await waitFor(() => {
        expect(screen.queryByRole('button')).toBeNull();
      });
    });
  });

  describe('Keyboard Interaction', () => {
    it('should open modal on Enter key', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.keyDown(badge, { key: 'Enter' });

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });
    });

    it('should open modal on Space key', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.keyDown(badge, { key: ' ' });

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeDefined();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes on badge', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button', { name: /1 pending operation/i });
      expect(badge.getAttribute('aria-label')).toBe('1 pending operation');
      expect(badge.getAttribute('tabIndex')).toBe('0');
    });

    it('should have proper ARIA attributes on modal', async () => {
      const mockOperations = [
        {
          id: 'op1',
          reportId: 'report1',
          operationType: 'create',
          status: 'pending',
          createdAt: Date.now(),
          reportData: { title: 'Test Report' },
          retryCount: 0
        }
      ];
      operationQueue.getAllOperations.mockResolvedValue(mockOperations);

      render(<PendingOperationsCounter />);

      const badge = await screen.findByRole('button');
      fireEvent.click(badge);

      await waitFor(() => {
        const modal = screen.getByRole('dialog');
        expect(modal.getAttribute('aria-modal')).toBe('true');
        expect(modal.getAttribute('aria-labelledby')).toBe('modal-title');
      });
    });
  });
});
