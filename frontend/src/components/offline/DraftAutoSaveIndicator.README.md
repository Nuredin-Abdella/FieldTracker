# DraftAutoSaveIndicator Component

## Overview

The `DraftAutoSaveIndicator` component provides visual feedback for draft report auto-save operations. It displays different states (saving, saved, error) with appropriate icons and timestamps, helping users understand when their work is being saved.

## Features

- **Saving State**: Displays "Saving..." with animated spinner
- **Saved State**: Shows "Saved" with checkmark and relative timestamp
- **Error State**: Displays error message with alert icon
- **Auto Fade-Out**: Fades out 3 seconds after showing "Saved" status
- **Relative Timestamps**: Updates every minute (e.g., "just now", "2 minutes ago")
- **Flexible Positioning**: Corner (absolute) or inline positioning
- **Accessibility**: Full ARIA support with live regions
- **Theme Matching**: Uses app color scheme (green for success, red for error, gray for saving)

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `draftId` | `string` | - | Draft ID (optional, for debugging) |
| `lastSaveTime` | `number \| null` | `null` | Timestamp of last successful save (ms since epoch) |
| `isSaving` | `boolean` | `false` | Whether auto-save is currently in progress |
| `saveError` | `string \| null` | `null` | Error message if save failed |
| `position` | `'corner' \| 'inline'` | `'corner'` | Position style |
| `className` | `string` | `''` | Additional CSS classes |

## Usage Examples

### Basic Usage - Corner Positioning

```jsx
import DraftAutoSaveIndicator from './components/offline/DraftAutoSaveIndicator';

function CreateReportForm() {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState(null);
  const [saveError, setSaveError] = useState(null);

  return (
    <div style={{ position: 'relative', padding: '24px' }}>
      <h2>Create Report</h2>
      
      {/* Indicator positioned in top-right corner */}
      <DraftAutoSaveIndicator
        draftId="draft-123"
        lastSaveTime={lastSaveTime}
        isSaving={isSaving}
        saveError={saveError}
        position="corner"
      />
      
      {/* Form fields... */}
    </div>
  );
}
```

### Inline Positioning

```jsx
<form>
  <div>
    {/* Form fields... */}
  </div>
  
  <button type="submit">Submit Report</button>
  
  {/* Indicator positioned inline below button */}
  <DraftAutoSaveIndicator
    lastSaveTime={lastSaveTime}
    isSaving={isSaving}
    saveError={saveError}
    position="inline"
  />
</form>
```

### Integration with DraftManager

```jsx
import DraftManager from '../../services/offline/DraftManager';

function ReportEditor({ draftId }) {
  const [formData, setFormData] = useState({});
  const [autoSaveState, setAutoSaveState] = useState({
    isSaving: false,
    lastSaveTime: null,
    saveError: null
  });

  // Set up auto-save every 30 seconds
  useEffect(() => {
    const timer = setInterval(async () => {
      if (formData.title || formData.description) {
        setAutoSaveState(prev => ({ ...prev, isSaving: true, saveError: null }));
        
        try {
          await DraftManager.saveDraft({ id: draftId, ...formData });
          setAutoSaveState(prev => ({
            ...prev,
            isSaving: false,
            lastSaveTime: Date.now()
          }));
        } catch (error) {
          setAutoSaveState(prev => ({
            ...prev,
            isSaving: false,
            saveError: error.message
          }));
        }
      }
    }, 30000); // 30 seconds

    return () => clearInterval(timer);
  }, [draftId, formData]);

  return (
    <div style={{ position: 'relative' }}>
      <DraftAutoSaveIndicator
        draftId={draftId}
        lastSaveTime={autoSaveState.lastSaveTime}
        isSaving={autoSaveState.isSaving}
        saveError={autoSaveState.saveError}
      />
      
      {/* Form... */}
    </div>
  );
}
```

## Component States

### 1. Saving State
- **Trigger**: `isSaving={true}`
- **Display**: Spinner icon + "Saving..."
- **Color**: Gray background (`#f3f4f6`)
- **Behavior**: Visible until save completes or fails

### 2. Saved State
- **Trigger**: `isSaving={false}` + `lastSaveTime` set
- **Display**: Checkmark icon + "Saved • Last saved: [time]"
- **Color**: Green background (`#dcfce7`)
- **Behavior**: Fades out after 3 seconds

### 3. Error State
- **Trigger**: `saveError` is not null
- **Display**: Alert icon + "Save failed: [error]"
- **Color**: Red background (`#fee2e2`)
- **Behavior**: Stays visible until error is cleared or retry succeeds

### 4. Hidden State
- **Trigger**: All props are falsy/null
- **Display**: Component not rendered
- **Behavior**: Takes up no space in layout

## Styling

The component uses inline styles and matches the app theme:

- **Success**: `#16a34a` (green) on `#dcfce7` background
- **Error**: `#dc2626` (red) on `#fee2e2` background  
- **Saving**: `#6b7280` (gray) on `#f3f4f6` background
- **Font**: System font stack
- **Size**: Small and unobtrusive (13px font)
- **Shadow**: `0 1px 3px rgba(0, 0, 0, 0.1)`
- **Transitions**: 500ms fade-out

## Positioning

### Corner Position (`position="corner"`)
- `position: absolute`
- `top: 12px; right: 12px`
- Parent container must have `position: relative`
- Best for forms and editors

### Inline Position (`position="inline"`)
- `display: inline-block`
- `marginTop: 8px`
- Flows with document layout
- Best below buttons or form sections

## Accessibility

The component implements full ARIA support:

- **Role**: `role="status"` for live region
- **Live Region**: `aria-live="polite"` for non-intrusive updates
- **Labels**: Descriptive `aria-label` for each state
- **Icons**: Marked with `aria-hidden="true"`

## Relative Time Formatting

The component formats timestamps as relative time:

| Time Difference | Display |
|-----------------|---------|
| < 5 seconds | "just now" |
| 5-59 seconds | "X seconds ago" |
| 1-59 minutes | "X minutes ago" (singular for 1) |
| 1-23 hours | "X hours ago" |
| 1+ days | "X days ago" |

Time updates every 60 seconds automatically.

## Testing

The component includes comprehensive tests:

- Saving state display
- Saved state with timestamps
- Error state display
- State transitions
- Fade-out behavior
- Positioning variants
- Visibility control
- Accessibility attributes
- Custom props

Run tests:
```bash
npm test -- DraftAutoSaveIndicator.test.jsx
```

## Requirements Satisfied

This component satisfies the following requirements from the offline-first specification:

- **Requirement 18.3**: Display auto-save status and timestamps
- **Requirement 18.4**: Indicate saving state with spinner and error state
- **Requirement 3.1**: Support draft management with auto-save feedback

## Browser Compatibility

- Modern browsers with ES6+ support
- CSS transitions support required for fade-out
- No IE11 support (uses modern React hooks)

## Related Components

- **StatusIndicator**: Shows online/offline status
- **DraftManager**: Handles draft persistence and auto-save logic
- **PersistenceLayer**: Underlying storage for drafts

## Notes

- The component does NOT handle auto-save logic itself - it only displays status
- Parent components must manage auto-save timers and state updates
- Use with `DraftManager` for complete auto-save functionality
- Timestamps are displayed in the user's local time zone
- The fade-out timer can be customized by modifying the `useEffect` delay (currently 3000ms)

