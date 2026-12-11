# Implementation Plan: Offline-First Functionality (Stage 5)

## Overview

This implementation plan organizes the creation of offline-first functionality into 8 phases with 40 discrete coding tasks. The tasks follow a logical progression from low-level persistence infrastructure through service worker implementation, UI components, quota management, application integration, and comprehensive testing. Each task produces working, integrated code that builds on previous steps.

---

## Phase 1: IndexedDB & Persistence Layer (Tasks 1-5)

The persistence layer is the foundation for all offline functionality. It abstracts IndexedDB (via Dexie.js) and provides a clean, promise-based API for CRUD operations on reports, drafts, operations, and metadata.

### Tasks

- [x] 1. Create OfflineDatabase service with Dexie.js initialization
  - Create `src/services/offline/OfflineDatabase.ts` with Dexie schema definition
  - Initialize four object stores: reports, drafts, operations, metadata
  - Define indexes on each store: `createdAt`, `userId`, `status`, `syncStatus`, `reportId`, `operationType`
  - Implement `initialize()` and `isAvailable()` lifecycle methods
  - Add error handling for IndexedDB failures with descriptive error codes
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Create PersistenceLayer with CRUD operations
  - Create `src/services/offline/PersistenceLayer.ts` with four sub-services
  - Implement `ReportsPersistence` with methods: `createReport`, `readReport`, `updateReport`, `deleteReport`, `getAllReports`, `getReportsByUserId`, `getReportsByStatus`, `getReportsByNotSynced`
  - Implement `DraftsPersistence` with methods: `createDraft`, `readDraft`, `updateDraft`, `deleteDraft`, `getAllDrafts`
  - Implement `OperationsPersistence` with methods: `addOperation`, `getOperations`, `removeOperation`, `clearOperations`, `getOperationCount`, `getOperationsByReportId`
  - Implement `MetadataPersistence` with methods: `createMetadata`, `readMetadata`, `updateMetadata`, `getAllMetadata`, `incrementLocalVersion`, `updateSyncStatus`
  - Soft-delete implementation: set `isDeleted=true` and `deletedAt=now` without removing records
  - Promise-based error handling with `PersistenceError` class
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 20.1, 20.2, 20.3, 20.4, 20.5, 20.6_

- [x] 3. Create OperationQueue for pending operations management
  - Create `src/services/offline/OperationQueue.ts`
  - Implement operation queuing with unique operation IDs and timestamps
  - Track operation sequence numbers for FIFO ordering
  - Support `enqueue`, `dequeue`, `peek`, `getOperationsByReportId`, `clear` methods
  - Add `idempotencyKey` generation: `${reportId}_${operationType}_${timestamp}`
  - Persist operations to IndexedDB for browser session survival
  - Track operation count and status transitions
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [x] 4. Create SyncMetadata tracking service
  - Create `src/services/offline/SyncMetadataManager.ts`
  - Initialize metadata when reports are created: `localVersionNumber=1`, `serverVersionNumber=0`, `syncStatus="pending_initial_sync"`
  - Implement `incrementLocalVersion()` on each offline edit
  - Track `lastSyncedAt`, `hasConflict`, `conflictResolutionStrategy` fields
  - Provide metadata queries: by reportId, by syncStatus, all metadata
  - Set up metadata store with reportId as primary key
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 19.1, 19.2, 19.3, 19.4, 19.5_

- [x]* 5. Write unit tests for persistence layer
  - Create `src/services/offline/__tests__/OfflineDatabase.test.ts`
  - Create `src/services/offline/__tests__/PersistenceLayer.test.ts`
  - Create `src/services/offline/__tests__/OperationQueue.test.ts`
  - Create `src/services/offline/__tests__/SyncMetadataManager.test.ts`
  - Test CRUD operations on all four object stores
  - Test index-based queries for efficiency
  - Test error handling for quota exceeded, not available errors
  - Test transaction atomicity and concurrency
  - Test soft delete behavior and query filtering
  - _Requirements: 2.1, 4.1, 5.1_

---

## Phase 2: Draft Management (Tasks 6-10)

Draft management enables users to save incomplete reports and resume editing them later. Auto-save functionality prevents data loss during editing sessions.

### Tasks

- [x] 6. Create DraftManager with auto-save functionality
  - Create `src/services/offline/DraftManager.ts`
  - Implement `createDraft`, `saveDraft`, `getDrafts`, `deleteDraft` methods
  - Support draft creation with partial form data
  - Implement draft restoration: load all saved fields into form on edit
  - Generate unique draft IDs using UUID v4
  - Store creation timestamp on initial save
  - Update `updatedAt` and `lastAutoSaveAt` on each save
  - Implement draft-to-report conversion: copy draft fields to report on submission
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 7. Implement 30-second auto-save timer
  - Extend `DraftManager` with auto-save scheduling
  - Implement `startAutoSave(draftId, interval)` with default 30-second interval
  - Implement `stopAutoSave(draftId)` to cancel timer on submission
  - Debounce consecutive saves to prevent excessive IndexedDB writes
  - Track auto-save state: last save time, is currently saving, any save errors
  - Implement retry logic for failed auto-saves: retry after 5 seconds
  - _Requirements: 3.5, 18.1, 18.2, 18.3, 18.4, 18.5, 18.6_

- [x] 8. Add draft validation integration
  - Create `src/services/offline/DraftValidator.ts`
  - Implement validation rules matching online editing: title 10-200 chars, description 20-2000 chars, valid enums
  - Collect all validation errors into array before reporting
  - Store validation errors in draft object without blocking save
  - Provide `isValidForSubmission()` method to check submission readiness
  - Validation happens on save but doesn't prevent draft persistence
  - _Requirements: 3.1, 7.7, 16.1_

- [x] 9. Add draft submission to report conversion
  - Create `src/services/offline/DraftSubmissionService.ts`
  - Implement `convertDraftToReport(draftId)` method
  - Validate draft is submission-ready before conversion
  - Create report from draft: assign UUID, set timestamps, initialize sync metadata
  - Queue "create" operation for report
  - Delete draft from storage on successful submission
  - Atomic handling: stop auto-save timer before draft removal to prevent race condition
  - Return report ID on success
  - _Requirements: 3.6, 6.1, 6.2, 6.3, 6.4, 6.5_

- [x]* 10. Write draft management tests
  - Create `src/services/offline/__tests__/DraftManager.test.ts`
  - Create `src/services/offline/__tests__/DraftValidator.test.ts`
  - Create `src/services/offline/__tests__/DraftSubmissionService.test.ts`
  - Test draft creation, loading, editing, and auto-save cycles
  - Test auto-save timer: 30-second intervals, retries on failure
  - Test validation error aggregation and storage
  - Test draft-to-report conversion: atomic operations, cleanup
  - Test that auto-save doesn't fire after submission
  - _Requirements: 3.1, 3.5, 7.7, 18.6_

---

## Phase 3: Network Detection & Status (Tasks 11-15)

Network status detection provides real-time awareness of online/offline state, with 1-second debouncing to prevent UI flickering during intermittent connections.

### Tasks

- [x] 11. Create NetworkStatusMonitor service
  - Create `src/services/offline/NetworkStatusMonitor.ts` as singleton
  - Query `navigator.onLine` on initialization to detect initial state
  - Listen to `online` and `offline` browser events
  - Emit status change events that UI components can subscribe to
  - Track status with `{ isOnline: boolean, since: timestamp }` object
  - Implement getters for current status
  - _Requirements: 12.1, 12.2, 12.3, 12.4_

- [x] 12. Implement online/offline event listeners with debouncing
  - Extend `NetworkStatusMonitor` with event subscription
  - Add `addEventListener(callback)` method returning unsubscribe function
  - Implement 1-second debounce to prevent rapid status flipping
  - Debounce logic: delay status change by 1 second, cancel if status flips again
  - Emit event only after status stabilizes for 1 second
  - Track debounce timer and pending state internally
  - _Requirements: 12.3, 12.7_

- [x] 13. Create OfflineContext for global state management
  - Create `src/context/OfflineContext.tsx`
  - Implement context provider that wraps entire app
  - Share persistence layer, network monitor, operation queue in context
  - Provide state: `isOnline`, `pendingOperationCount`, `lastSyncTime`
  - Implement methods: `createReport`, `updateReport`, `deleteReport`, `saveDraft`, `getOperations`
  - Subscribe network monitor to update `isOnline` state
  - Subscribe operation queue to update `pendingOperationCount`
  - Emit events that components can subscribe to
  - _Requirements: 12.1, 12.4, 12.5, 12.6_

- [x] 14. Implement event subscription system in OfflineContext
  - Extend `OfflineContext` with event emitter pattern
  - Implement `on(eventName, callback)` method for subscriptions
  - Implement `off(eventName, callback)` for unsubscriptions
  - Emit events: "status-changed", "operation-queued", "operation-removed", "metadata-updated"
  - Use event emitter to notify UI of state changes without re-renders
  - Ensure cleanup: remove listeners on component unmount
  - _Requirements: 12.4_

- [x]* 15. Write network detection tests
  - Create `src/services/offline/__tests__/NetworkStatusMonitor.test.ts`
  - Create `src/context/__tests__/OfflineContext.test.ts`
  - Test initial state detection: online vs offline
  - Test event listener registration and notification
  - Test 1-second debounce: rapid connects/disconnects don't trigger multiple events
  - Test context provider: state updates propagate to consumers
  - Test event subscription cleanup
  - _Requirements: 12.1, 12.2, 12.3, 12.7_

---

## Phase 4: Service Worker & PWA (Tasks 16-20)

Service worker implementation provides offline capability through intelligent caching strategies. The service worker intercepts fetch requests and serves cached content when the network is unavailable.

### Tasks

- [x] 16. Create service-worker.js with caching infrastructure
  - Create `public/service-worker.js` with Dexie-compatible cache handling
  - Import `idb` library for cache management
  - Define cache names: `CURRENT_CACHE_NAME = "fieldtracks-v${version}-${hash}"`
  - Implement install event: pre-cache all required assets
  - Implement activate event: clean old caches, claim clients
  - Implement fetch event dispatcher routing to strategies
  - Add versioning mechanism: cache name includes version hash
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 11.1, 11.5_

- [x] 17. Implement network-first strategy for HTML files
  - Extend `public/service-worker.js` with `networkFirst()` handler
  - Strategy: try network first, cache on success, fall back to cached version
  - Detect HTML files by extension (*.html) or Content-Type header
  - Cache successful responses for future offline use
  - If network fails and no cache exists, serve offline fallback page
  - Timeout network requests after 5 seconds to avoid hanging
  - _Requirements: 11.4, 12.5, 12.6_

- [x] 18. Implement cache-first strategy for versioned assets
  - Extend `public/service-worker.js` with `cacheFirst()` handler
  - Strategy: check cache first, use cached if available, fetch from network if missing
  - Detect versioned assets by content hash in filename (e.g., bundle.a1b2c3.js)
  - Add versioned assets to cache during install event
  - Cache new assets on demand during runtime
  - Return 404 if asset not in cache and network unavailable
  - _Requirements: 11.2, 11.3, 11.4_

- [x] 19. Create manifest.json for PWA configuration
  - Create `public/manifest.json`
  - Configure PWA properties: name, short_name, description, start_url, display mode
  - Set display mode to "standalone" for native-like experience
  - Define theme_color and background_color
  - Create icon array with both raster (192px, 512px) and maskable variants
  - Include mandatory icon sizes regardless of total count
  - Add app categories and screenshots
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 20. Register service worker in main app and add manifest link
  - Update `src/main.tsx` to register service worker on app load
  - Implement `registerServiceWorker()` function
  - Catch registration errors and log without breaking app
  - Add `<link rel="manifest" href="/manifest.json">` to `index.html`
  - Add `<link rel="apple-touch-icon">` for iOS support
  - Add `<meta name="theme-color">` to HTML head
  - Log service worker registration status for debugging
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

---

## Phase 5: UI Components (Tasks 21-25)

UI components display offline status and pending operations to users, providing clear visibility into the application state and pending changes.

### Tasks

- [x] 21. Create StatusIndicator component (online/offline with count)
  - Create `src/components/offline/StatusIndicator.tsx`
  - Display "Online" with green icon when online
  - Display "Offline" with red icon when offline
  - Show pending operation count badge: "Offline - 3 pending changes"
  - Implement click handler to show tooltip/modal with details
  - Animate transition between online and offline states
  - Display: current status, time offline, pending changes count, sync info
  - Props: `{ isOnline, pendingOperationCount, isDebugMode }`
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

- [x] 22. Create PendingOperationsCounter component
  - Create `src/components/offline/PendingOperationsCounter.tsx`
  - Display operation count in badge (only when count > 0)
  - Increment count immediately when operation queued
  - Decrement count when operation removed
  - Hide badge when count reaches zero
  - Implement click handler to open operations list modal
  - Props: `{ count, onClick }`
  - _Requirements: 14.1, 14.2, 14.3, 14.4_

- [x] 23. Create OfflineWarningBanner component
  - Create `src/components/offline/OfflineWarningBanner.tsx`
  - Display full-width banner at top of page when offline
  - Show warning message: "You are offline. Changes will be queued for sync."
  - Include badge showing pending operation count
  - Animate in/out when transitioning between online/offline
  - Provide dismiss option that hides banner but doesn't affect functionality
  - Props: `{ isOffline, pendingOperationCount }`
  - _Requirements: 12.5_

- [x] 24. Create DraftAutoSaveIndicator component
  - Create `src/components/offline/DraftAutoSaveIndicator.tsx`
  - Display auto-save status in report/draft creation form
  - Show timestamp: "Last saved: now" or "Last saved: 2 minutes ago"
  - Indicate saving state: "Saving..." spinner during auto-save
  - Display error state if auto-save fails with retry status
  - Update timestamp every minute to show relative time
  - Props: `{ lastSaveTime, isSaving, error }`
  - _Requirements: 18.3, 18.4_

- [x] 25. Integrate UI components into existing layout
  - Update `src/components/Layout.jsx` to include StatusIndicator
  - Add OfflineWarningBanner at top of Layout
  - Integrate PendingOperationsCounter in header or sidebar
  - Provide `isOnline` and `pendingOperationCount` from OfflineContext
  - Ensure components are always visible and updated
  - Test component rendering with mock offline context
  - _Requirements: 12.5, 13.1_

---

## Phase 6: Storage Quota Management (Tasks 26-30)

Storage quota management monitors device storage and provides warnings when approaching limits, helping users manage local storage consumption.

### Tasks

- [x] 26. Create StorageManager service
  - Create `src/services/offline/StorageManager.ts`
  - Implement `getStorageStatus()` method using Storage API
  - Query available quota and current usage
  - Provide persistent storage request if quota available
  - Calculate usage for reports, drafts, operations separately
  - _Requirements: 17.1, 17.2_

- [x] 27. Implement quota checking at 80% and 90% thresholds
  - Extend `StorageManager` with threshold checking
  - Check 80% threshold: allow write, log warning (not user-facing)
  - Check 90% threshold: allow write, display user warning
  - Implement `checkQuota()` method called before major writes
  - Return quota status: `{ threshold: "normal" | "warning" | "critical", percentage }`
  - _Requirements: 17.2, 17.3_

- [x] 28. Add storage quota warnings and notifications
  - Create warning UI using existing notification system
  - Display at 90%: "Local storage is nearly full. Consider syncing changes or clearing old data."
  - Suggest user actions: clear drafts, archive old reports, sync pending changes
  - Implement dismissible notification
  - Track notification: show once per session
  - _Requirements: 17.3, 17.5_

- [x] 29. Implement cleanup strategies for quota management
  - Extend `StorageManager` with cleanup methods
  - Implement `clearOldDrafts(daysOld)` to remove drafts older than N days
  - Implement `archiveOldReports(daysOld)` to mark reports for deletion
  - Provide `suggestCleanup()` method with recommendations
  - Calculate storage freed by each action
  - _Requirements: 17.5, 17.6_

- [x]* 30. Write quota management tests
  - Create `src/services/offline/__tests__/StorageManager.test.ts`
  - Test storage quota calculation and estimation
  - Test 80% and 90% threshold detection
  - Test warning display and dismissal
  - Test cleanup action calculations
  - Test persistent storage request (if available)
  - _Requirements: 17.1, 17.2, 17.3_

---

## Phase 7: Application Integration (Tasks 31-35)

Application integration wires all offline components together and enables offline functionality throughout the entire app.

### Tasks

- [x] 31. Update App.jsx initialization sequence
  - Create `src/services/offline/ApplicationInitializer.ts`
  - Implement initialization order: (1) IndexedDB, (2) Service Worker, (3) Network status, (4) Load persisted data, (5) UI ready
  - Initialize OfflineDatabase and handle failures gracefully
  - Register service worker with error handling
  - Start NetworkStatusMonitor
  - Load all persisted data into memory
  - Display UI once initialization complete (max 5-second wait)
  - Show error message if any step fails critically
  - _Requirements: 23.1, 23.2, 23.3, 23.4_

- [x] 32. Add OfflineContext provider to app tree
  - Wrap App.jsx with `<OfflineContextProvider>`
  - Initialize context with persistence layer, network monitor, operation queue
  - Subscribe to network status changes
  - Subscribe to operation queue changes
  - Provide initial state: `isOnline`, `pendingOperationCount`, loaded from initialization
  - Ensure context is available to all components
  - _Requirements: 12.1, 12.4_

- [x] 33. Update existing pages to use offline features
  - Update `MyReportsPage.jsx` to load reports from persistence layer
  - Display both synced and pending-sync reports
  - Show pending badge on offline-created reports
  - Update `ReportDetailPage.jsx` to load from local storage
  - Update report lists to reflect offline changes
  - Subscribe to operation queue changes for real-time updates
  - _Requirements: 2.3, 6.6, 6.7_

- [x] 34. Update CreateReportPage for offline creation
  - Modify `CreateReportPage.jsx` to work offline
  - Generate UUID client-side for new reports
  - Queue "create" operation when user submits offline
  - Display success message: "Report queued for sync"
  - Show warning: "You are offline. Report will sync when online."
  - Set report timestamps to current time
  - Initialize sync metadata with pending status
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 13.7_

- [x] 35. Update MyReportsPage to show pending reports
  - Extend `MyReportsPage.jsx` to filter and display pending reports
  - Add "Pending Reports" section showing offline-created or edited reports
  - Display pending badge with operation count per report
  - Show "Syncing..." state for reports being synchronized
  - Display conflict resolution UI when needed (Stage 6)
  - Sort pending reports by created time, most recent first
  - _Requirements: 2.3, 6.6, 6.7, 14.5_

---

## Phase 8: Testing & Validation (Tasks 36-40)

Comprehensive testing ensures offline functionality works correctly across various scenarios including network transitions, browser refresh, storage quota, and concurrent operations.

### Tasks

- [x] 36. Write integration tests for offline workflows
  - Create `src/__tests__/offline/offline-workflows.integration.test.ts`
  - Test complete offline report creation flow
  - Test report editing and auto-save cycle
  - Test draft creation and submission
  - Test offline → online → offline transitions
  - Test multiple reports queued simultaneously
  - Verify operation ordering maintained
  - _Requirements: 2.1, 3.1, 4.1, 6.1, 7.1_

- [x] 37. Test data persistence across browser refresh
  - Create `src/__tests__/offline/persistence-refresh.test.ts`
  - Simulate browser refresh using IndexedDB directly
  - Verify all reports, drafts, operations survive refresh
  - Test that UI restores state correctly
  - Test that pending operations are preserved
  - Verify timestamps and metadata are intact
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 38. Test offline report creation and editing
  - Create `src/__tests__/offline/offline-report-operations.test.ts`
  - Test create operation: UUID generation, timestamp setting, metadata initialization
  - Test update operation: field changes tracked, local version incremented
  - Test delete operation: soft delete flag set, record preserved
  - Test multiple edits to same report: operations queued in order
  - Test validation during offline operations
  - Verify operation queue maintains FIFO order
  - _Requirements: 6.1, 6.2, 6.3, 7.1, 7.2, 7.3_

- [x] 39. Write end-to-end tests for offline scenarios
  - Create `src/__tests__/offline/offline-e2e.test.ts`
  - Test: offline → create report → switch online → pending shows in list
  - Test: offline → edit report → auto-save every 30s → close → reopen → draft restored
  - Test: offline → draft created → submit → queued operation created → online shows report
  - Test: offline → no network detection → create report → go online → sync indicator shows
  - Test: offline → exceed quota → warning shown → user clears drafts → quota recovers
  - _Requirements: 6.1, 7.1, 8.1, 12.1, 12.7_

- [x] 40. Test PWA installability and service worker caching
  - Create `src/__tests__/offline/pwa-functionality.test.ts`
  - Test manifest.json validity: required fields present
  - Test service worker registration on app load
  - Test static asset caching during install event
  - Test HTML network-first strategy: network success, network failure with cache fallback
  - Test versioned asset cache-first strategy
  - Test offline fallback page served for uncached routes
  - Test icon loading and display
  - _Requirements: 9.1, 10.1, 10.2, 11.1, 11.2, 11.4, 11.5_

---

## Checkpoint - Phase Completions

- [x] Checkpoint after Phase 1: Ensure all persistence layer tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] Checkpoint after Phase 2: Ensure draft management and auto-save tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] Checkpoint after Phase 3: Ensure network detection and context tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] Checkpoint after Phase 4: Test service worker and PWA functionality manually
  - Ensure all tests pass, ask the user if questions arise.

- [x] Checkpoint after Phase 5: Verify UI components display correctly with offline context
  - Ensure all tests pass, ask the user if questions arise.

- [x] Checkpoint after Phase 6: Ensure storage quota management works with realistic data
  - Ensure all tests pass, ask the user if questions arise.

- [x] Checkpoint after Phase 7: Test complete app initialization with offline features
  - Ensure all tests pass, ask the user if questions arise.

- [x] Checkpoint after Phase 8: All integration and end-to-end tests pass
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

### Implementation Guidelines

- **Incremental Integration**: Each task builds on previous tasks. No orphaned code exists; all components are integrated by task completion.
- **Error Handling**: All async operations catch and handle errors gracefully. IndexedDB failures display user-friendly messages.
- **TypeScript**: Use TypeScript for all new services and components for type safety.
- **Testing Strategy**: 
  - Unit tests validate individual components in isolation
  - Integration tests verify components work together
  - E2E tests simulate real user workflows
  - Optional test tasks (marked with `*`) can be skipped for MVP but are recommended for quality
- **Persistence**: All data persists to IndexedDB; loss of data is not acceptable
- **Network Transitions**: The system handles rapid online/offline transitions gracefully with 1-second debouncing
- **Validation**: Offline validation matches online validation rules; aggregates all errors
- **Service Worker**: Version updates automatically; no manual cache busting needed
- **UI Consistency**: Offline UI components integrate seamlessly with existing design

### Dependencies

- **Phase 1 is a prerequisite** for all other phases; don't start Phase 2+ until Phase 1 is complete
- **Phase 3 must be complete** before Phase 5 (UI needs NetworkStatusMonitor)
- **Phase 4 is independent** but Phase 5 UI depends on Phase 3
- **Phase 6 can proceed in parallel** with Phases 2-4 after Phase 1
- **Phase 7 integrates** all previous phases
- **Phase 8 begins** after Phase 7 is complete

### Test Coverage Expectations

- **Unit tests**: 80%+ code coverage for services
- **Integration tests**: All multi-component workflows
- **E2E tests**: Critical user paths (offline creation, sync, quota management)
- **Optional tests**: Can be deferred to post-MVP, but highly recommended

### Deployment Considerations

- Service worker version must be updated on each build
- Manifest.json must be valid and served with correct MIME type
- IndexedDB quota available depends on browser and permissions
- Persistent storage request requires user permission on some browsers

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2", "3", "4"] },
    { "id": 1, "tasks": ["5", "6", "7", "8", "11"] },
    { "id": 2, "tasks": ["9", "10", "12", "13", "16"] },
    { "id": 3, "tasks": ["14", "15", "17", "18", "19", "26"] },
    { "id": 4, "tasks": ["20", "21", "22", "23", "27"] },
    { "id": 5, "tasks": ["24", "25", "28", "29"] },
    { "id": 6, "tasks": ["30", "31", "32"] },
    { "id": 7, "tasks": ["33", "34", "35"] },
    { "id": 8, "tasks": ["36", "37", "38", "39", "40"] }
  ]
}
```

---

## Implementation Summary

**Total Tasks**: 40 (8 phases)
**Estimated Effort**: 320-400 developer-hours
**Testing Tasks**: 8 (optional sub-tasks marked with `*`)

This implementation plan creates a complete offline-first system that:
- ✅ Persists all data locally to IndexedDB
- ✅ Queues operations for later synchronization
- ✅ Provides clear online/offline status to users
- ✅ Implements PWA with service worker caching
- ✅ Auto-saves draft reports every 30 seconds
- ✅ Tracks sync metadata for conflict resolution
- ✅ Manages storage quota and provides cleanup options
- ✅ Integrates seamlessly with existing application
- ✅ Includes comprehensive testing for reliability

The system is fully testable at each phase, with no blocking dependencies between parallel task waves.
