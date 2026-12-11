# PendingOperationsCounter Component

A React component that displays a floating badge showing the count of pending sync operations with a detailed modal view.

## Files Created

1. **PendingOperationsCounter.jsx** - Main component implementation
2. **PendingOperationsCounter.css** - Component styling matching app theme
3. **PendingOperationsCounter.test.jsx** - Comprehensive test suite (30 tests, all passing)
4. **PendingOperationsCounter.example.jsx** - Usage examples and documentation

## Features

### Badge Display
- **Auto-visibility**: Only shows when operations count > 0
- **Real-time updates**: Subscribes to OperationQueue events
- **Animated icon**: Spinning sync icon to indicate activity
- **Operation count**: Shows total number of pending operations
- **Fixed position**: Bottom-right corner of the screen
- **Clickable**: Opens detailed modal on click

### Modal Features
- **FIFO ordering**: Operations sorted by timestamp (oldest first)
- **Operation details**:
  - Type badge (Create/Update/Delete)
  - Status with color coding:
    - Pending (blue)
    - Syncing (blue)
    - Failed (red)
    - Retrying (orange)
    - Completed (green)
  - Report title or farm name
  - Relative timestamp (e.g., "5 mins ago", "2 hours ago")
  - Retry count for failed operations
  - Error messages for failed operations
- **Close options**: Close button or click overlay
- **Responsive**: Works on mobile and desktop

### Real-time Updates
Automatically subscribes to all OperationQueue events:
- `operation-enqueued` - New operation added
- `operation-dequeued` - Operation removed
- `operation-completed` - Operation finished successfully
- `operation-status-changed` - Status updated
- `operation-retrying` - Retry attempt
- `operation-failed` - Operation failed
- `queue-cleared` - All operations cleared

## Usage

```jsx
import PendingOperationsCounter from './components/offline/PendingOperationsCounter';

function App() {
  return (
    <div className="app">
      {/* Your app content */}
      <main>
        {/* ... */}
      </main>

      {/* Add the counter - it manages its own visibility */}
      <PendingOperationsCounter />
    </div>
  );
}
```

## Props

**None required** - The component is self-contained and manages its own state.

## Integration

The component integrates automatically with:
- **OperationQueue** - Gets operations and subscribes to events
- **App theme** - Uses CSS variables from `styles/index.css`

## Accessibility

- **ARIA labels**: Proper labels for screen readers
- **Keyboard navigation**: Enter/Space to open modal
- **Focus management**: Proper focus handling
- **Role attributes**: Correct dialog and button roles
- **Tab index**: Keyboard accessible elements

## Responsive Design

- **Desktop**: Badge in bottom-right, full modal width
- **Mobile**: Adjusted sizing, optimized touch targets
- **Reduced motion**: Respects prefers-reduced-motion preference

## Tests

30 comprehensive tests covering:
- Badge visibility and counting
- Modal open/close interactions
- Operation list display (FIFO order)
- Operation type, status, and details
- Real-time updates via events
- Keyboard interactions
- Accessibility features

**All tests passing** ✓

## Styling

Matches the app theme using CSS variables:
- Colors from `--color-*` variables
- Typography from `--font-*` variables
- Spacing from `--spacing-*` variables
- Shadows from `--shadow-*` variables
- Transitions from `--transition-*` variables

Customizable via `PendingOperationsCounter.css`.

## Browser Support

Supports all modern browsers with:
- CSS Grid and Flexbox
- CSS Custom Properties (variables)
- ES6+ JavaScript
- React 18+

## Performance

- **Efficient updates**: Only re-renders on actual changes
- **Event cleanup**: Unsubscribes from events on unmount
- **Conditional rendering**: Badge hidden when count is 0
- **Optimized sorting**: Operations sorted once per update

## Examples

See `PendingOperationsCounter.example.jsx` for detailed usage examples including:
- Basic usage in app layout
- Integration with other offline components
- Customization options
- Event handling examples
