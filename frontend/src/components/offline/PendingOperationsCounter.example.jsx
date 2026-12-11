import React from 'react';
import PendingOperationsCounter from './PendingOperationsCounter.jsx';

/**
 * PendingOperationsCounter Usage Examples
 * 
 * This component displays a floating badge showing the count of pending sync operations
 * and provides a detailed modal view when clicked.
 */

// ============================================================================
// Example 1: Basic Usage in App Layout
// ============================================================================
export const BasicUsageExample = () => {
  return (
    <div className="app">
      {/* Your app content */}
      <main>
        <h1>Field Tracker App</h1>
        {/* ... */}
      </main>

      {/* Add PendingOperationsCounter - it manages its own visibility */}
      <PendingOperationsCounter />
    </div>
  );
};

// ============================================================================
// Example 2: Usage in Layout Component
// ============================================================================
export const LayoutExample = ({ children }) => {
  return (
    <div className="layout">
      <header>
        <nav>{/* Navigation */}</nav>
      </header>

      <main>{children}</main>

      <footer>{/* Footer content */}</footer>

      {/* Badge appears in bottom-right corner */}
      <PendingOperationsCounter />
    </div>
  );
};

// ============================================================================
// Example 3: Usage with Status Indicator
// ============================================================================
import StatusIndicator from './StatusIndicator.jsx';

export const WithStatusIndicatorExample = () => {
  return (
    <div className="app">
      {/* Status indicator in header/navbar */}
      <header>
        <StatusIndicator />
      </header>

      <main>{/* App content */}</main>

      {/* Pending operations counter as floating badge */}
      <PendingOperationsCounter />
    </div>
  );
};

// ============================================================================
// Component Features
// ============================================================================

/**
 * Features:
 * 
 * 1. Auto-visibility:
 *    - Badge only appears when there are pending operations
 *    - Automatically hides when queue is empty
 * 
 * 2. Real-time updates:
 *    - Subscribes to OperationQueue events
 *    - Updates count immediately when operations are added/removed
 *    - Updates operation status in real-time
 * 
 * 3. Badge display:
 *    - Shows count of all operations (pending, syncing, failed, retrying)
 *    - Spinning sync icon
 *    - Fixed position in bottom-right corner
 *    - Click to open detailed modal
 * 
 * 4. Modal features:
 *    - Lists all operations in FIFO order (oldest first)
 *    - Shows operation type (Create/Update/Delete)
 *    - Shows status with color coding:
 *      - Pending (blue)
 *      - Syncing (blue)
 *      - Failed (red)
 *      - Retrying (orange)
 *      - Completed (green)
 *    - Shows report title or farm name
 *    - Shows relative timestamp (e.g., "5 mins ago")
 *    - Shows retry count for retrying operations
 *    - Shows error messages for failed operations
 *    - Close via close button or clicking overlay
 * 
 * 5. Accessibility:
 *    - Proper ARIA labels and roles
 *    - Keyboard navigation (Enter/Space to open)
 *    - Focus management
 *    - Screen reader friendly
 * 
 * 6. Responsive design:
 *    - Mobile-friendly
 *    - Adapts to screen size
 *    - Touch-friendly interactions
 */

// ============================================================================
// Styling Customization
// ============================================================================

/**
 * To customize the appearance, you can override CSS variables:
 * 
 * .pending-operations-badge {
 *   --badge-bg: var(--color-primary);
 *   --badge-color: var(--color-white);
 *   --badge-radius: var(--radius-xl);
 *   bottom: 1.5rem;  // Position from bottom
 *   right: 1.5rem;   // Position from right
 * }
 * 
 * Or add custom CSS classes by modifying PendingOperationsCounter.css
 */

// ============================================================================
// Integration with OperationQueue
// ============================================================================

/**
 * The component automatically integrates with OperationQueue:
 * 
 * import operationQueue from '../../services/offline/OperationQueue.js';
 * 
 * // Add operation (automatically updates badge)
 * await operationQueue.enqueue({
 *   reportId: 'report123',
 *   operationType: 'create',
 *   reportData: { title: 'New Report', ... }
 * });
 * 
 * // Complete operation (automatically updates badge)
 * await operationQueue.markAsCompleted('operationId');
 * 
 * The badge will automatically reflect these changes in real-time.
 */

// ============================================================================
// No Props Required
// ============================================================================

/**
 * The component is self-contained and requires no props:
 * 
 * ✅ <PendingOperationsCounter />
 * 
 * It manages its own state and subscribes to the OperationQueue automatically.
 */

export default {
  BasicUsageExample,
  LayoutExample,
  WithStatusIndicatorExample,
};
