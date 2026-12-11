# OfflineContext Usage Guide

## Overview

The `OfflineContext` provides global offline state to all components in the application.

## Context Values Provided

### State
- `isOnline` - boolean status (online/offline)
- `pendingOperations` - count of operations waiting to sync
- `offlineTime` - milliseconds offline (0 when online)
- `draftCount` - number of saved drafts for current user
- `storageQuota` - {used, total, percent} storage information
- `lastSyncTime` - timestamp of last sync
- `isInitialized` - boolean indicating if services are ready
- `initError` - error message if initialization failed

### Methods
- `refreshOfflineState()` - refresh all state (pending count, drafts, quota, etc.)
- `createReport(reportData)` - create a report offline
- `updateReport(reportId, updates)` - update a report offline
- `deleteReport(reportId)` - delete a report offline
- `saveDraft(userId, draftData)` - save a draft
- `getOperations(options)` - get pending operations
- `removeOperation(operationId)` - remove an operation (used by sync)

### Event Subscription
- `on(eventName, callback)` - subscribe to events
- `off(eventName, callback)` - unsubscribe from events

## Setup

### 1. Wrap your app with OfflineProvider

```jsx
// In main.jsx or App.jsx
import { OfflineContextProvider } from './context/OfflineContext';

function App() {
  return (
    <OfflineContextProvider>
      <YourApp />
    </OfflineContextProvider>
  );
}
```

### 2. Use the `useOffline()` hook in components

```jsx
import { useOffline } from '../context/OfflineContext';

function MyComponent() {
  const { 
    isOnline, 
    pendingOperations, 
    offlineTime,
    draftCount,
    storageQuota,
    refreshOfflineState 
  } = useOffline();

  return (
    <div>
      <p>Status: {isOnline ? 'Online' : 'Offline'}</p>
      <p>Pending: {pendingOperations}</p>
      <p>Offline for: {offlineTime}ms</p>
      <p>Drafts: {draftCount}</p>
      <p>Storage: {storageQuota.percent}% used</p>
      <button onClick={refreshOfflineState}>Refresh</button>
    </div>
  );
}
```

### 3. For full access to services and methods, use `useOfflineContext()`

```jsx
import { useOfflineContext } from '../context/OfflineContext';

function ReportForm() {
  const { createReport, isOnline } = useOfflineContext();

  const handleSubmit = async (formData) => {
    try {
      const report = await createReport({
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        creator: { id: userId, name: 'User Name', role: 'fieldworker' }
      });
      console.log('Report created:', report.id);
    } catch (error) {
      console.error('Failed to create report:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* form fields */}
      {!isOnline && <p>You are offline. Report will sync when online.</p>}
    </form>
  );
}
```

## Event Subscription

Subscribe to context events:

```jsx
import { useOfflineContext } from '../context/OfflineContext';

function StatusMonitor() {
  const { on, off } = useOfflineContext();

  useEffect(() => {
    const handleStatusChange = ({ isOnline }) => {
      console.log('Status changed:', isOnline ? 'online' : 'offline');
    };

    // Subscribe
    const unsubscribe = on('status-changed', handleStatusChange);

    // Cleanup
    return () => unsubscribe();
  }, [on, off]);

  return <div>Monitoring status...</div>;
}
```

### Available Events

- `status-changed` - fired when online/offline status changes
- `operation-queued` - fired when an operation is added to queue
- `operation-removed` - fired when an operation is removed from queue
- `report-created` - fired when a report is created
- `report-updated` - fired when a report is updated
- `report-deleted` - fired when a report is deleted
- `draft-created` - fired when a draft is created

## State Updates

The context automatically updates state when:
- Network status changes (online/offline)
- Operations are queued or completed
- Drafts are created or deleted
- Offline time increases (every second when offline)

Call `refreshOfflineState()` to manually refresh:
- Pending operation count
- Draft count
- Storage quota
- Offline time

## Storage Quota

The `storageQuota` object contains:
- `used` - bytes used
- `total` - total bytes available
- `percent` - percentage used (0-100)

```jsx
const { storageQuota } = useOffline();

if (storageQuota.percent > 90) {
  console.warn('Storage almost full!');
}
```

## Offline Time

The `offlineTime` value is in milliseconds and updates every second when offline:

```jsx
const { offlineTime } = useOffline();

const seconds = Math.floor(offlineTime / 1000);
const minutes = Math.floor(seconds / 60);

// Display: "Offline for 2 minutes"
```

## Best Practices

1. **Always check initialization status** before using services:
   ```jsx
   const { isInitialized, initError } = useOfflineContext();
   
   if (!isInitialized) {
     return <Loading />;
   }
   
   if (initError) {
     return <Error message={initError} />;
   }
   ```

2. **Use the simplified `useOffline()` hook** when you only need state values

3. **Call `refreshOfflineState()`** after batch operations to update counts

4. **Subscribe to events** for real-time updates instead of polling

5. **Store user ID** when creating drafts for accurate draft counts:
   ```jsx
   const { saveDraft } = useOfflineContext();
   await saveDraft(currentUserId, draftData);
   ```
