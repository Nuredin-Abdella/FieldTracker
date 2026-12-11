# Requirements Document

## Introduction

### Stage 5: Offline-First Functionality

This document specifies the requirements for Stage 5: Offline-First Functionality of the FieldTracks field issue tracker application. This stage focuses on enabling the application to function seamlessly when users have intermittent or no internet connectivity. The system will store reports and pending operations locally using IndexedDB, support offline report creation and editing, persist data across browser sessions, provide progressive web app capabilities, and display clear online/offline status indicators to users.

Stage 5 does NOT include the synchronization engine (Stage 6), but establishes the foundation for future sync implementation through well-structured local storage and operation queuing.

## Glossary

- **Offline-First Application**: An application designed to work seamlessly without internet connectivity, storing data locally and queuing operations for later synchronization
- **IndexedDB**: Browser-based NoSQL database that persists data locally on the client device
- **Local Storage**: Mechanism for persisting application state and report data on the user's browser
- **Pending Operation**: An action (create, update, delete) on a report that has been queued for synchronization
- **Operation Queue**: A data structure storing all pending operations in the order they were created
- **Draft Report**: A partially completed report saved locally but not yet submitted to the server
- **Sync Metadata**: Information tracking the synchronization state of each report (version numbers, last sync timestamp, conflict status)
- **PWA (Progressive Web App)**: A web application that provides native app-like features including offline functionality, installability, and asset caching
- **Web Manifest**: JSON file defining PWA metadata (name, icons, theme colors, start URL, display mode)
- **Service Worker**: JavaScript worker that runs in the background, enabling offline support, caching strategies, and push notifications
- **Asset Caching**: Browser-side cache strategy for storing application scripts, stylesheets, and static assets
- **Online Status**: The user's current network connectivity state (online or offline)
- **Status Indicator**: UI element that displays the application's current online/offline status to the user
- **Conflict Detection**: Identification of situations where both local and server versions of a report have been modified
- **Network Status API**: Browser API that provides information about the user's network connectivity (`navigator.onLine`, `online`/`offline` events)
- **FieldWorker**: User role that creates and edits reports in the field
- **Coordinator**: User role that reviews and manages reports from an office
- **Report**: An issue or task created by field workers to be tracked and managed
- **Local Version Number**: The version of a report as stored in the local database (incremented on local edits)
- **Server Version Number**: The version of a report as stored on the server (incremented on server updates)
- **Persistence Layer**: The IndexedDB abstraction providing create, read, update, delete operations for local storage
- **Report Store**: IndexedDB object store containing all reports
- **Draft Store**: IndexedDB object store containing draft reports
- **Operation Store**: IndexedDB object store containing pending operations
- **Metadata Store**: IndexedDB object store containing sync metadata

## Requirements

### Requirement 1: IndexedDB Database Initialization

**User Story:** As a developer, I want the IndexedDB database to be automatically initialized when the application loads, so that the application has a ready-to-use persistence layer for offline data storage.

#### Acceptance Criteria

1. WHEN the application loads, THE OfflineDatabase SHALL create an IndexedDB database named "FieldTracks" if it does not already exist
2. WHEN the database is created, THE OfflineDatabase SHALL create four object stores: "reports", "drafts", "operations", and "metadata"
3. WHEN the database is initialized, THE OfflineDatabase SHALL create appropriate indexes on each object store for efficient querying (by ID, createdAt, userId, and syncStatus)
4. WHEN the application attempts database operations, THE OfflineDatabase SHALL return an error if database initialization fails
5. WHEN the database already exists from a previous session, THE OfflineDatabase SHALL use the existing database without creating a new one

---

### Requirement 2: Local Report Storage and Retrieval

**User Story:** As a field worker, I want all my reports to be stored locally on my device, so that I can view them anytime without requiring an internet connection.

#### Acceptance Criteria

1. WHEN a report is created or modified on the server, THE PersistenceLayer SHALL store the complete report object in the "reports" object store
2. WHEN a report is retrieved, THE PersistenceLayer SHALL return the report object with all fields intact (id, title, description, priority, status, location, coordinates, creator, timestamps, version numbers, and syncStatus)
3. WHEN querying reports by user ID, THE PersistenceLayer SHALL return all reports created by that user, sorted by most recent first
4. WHEN querying reports by status, THE PersistenceLayer SHALL return only reports with the specified status value
5. WHEN updating a report locally, THE PersistenceLayer SHALL update the existing report in storage and increment the local version number
6. WHEN deleting a report locally, THE PersistenceLayer SHALL mark the report as deleted (soft delete) rather than removing it from storage
7. WHEN retrieving deleted reports, THE PersistenceLayer SHALL exclude soft-deleted reports from query results by default

---

### Requirement 3: Draft Report Management

**User Story:** As a field worker, I want to save incomplete reports as drafts locally, so that I can resume editing them later without losing my work.

#### Acceptance Criteria

1. WHEN a user starts creating a report but does not submit it, THE DraftManager SHALL allow the user to save the incomplete report as a draft
2. WHEN a draft is saved, THE DraftManager SHALL store it in the "drafts" object store with an auto-generated draft ID and the creation timestamp
3. WHEN a user views their draft reports, THE DraftManager SHALL display all saved drafts sorted by last-modified timestamp (updated on each auto-save)
4. WHEN a user opens a draft for editing, THE DraftManager SHALL load all previously saved draft fields and restore them in the form
5. WHEN a user edits a draft, THE DraftManager SHALL auto-save the draft every 30 seconds to prevent data loss
6. WHEN a draft is converted to a submitted report, THE DraftManager SHALL remove the draft from the "drafts" object store
7. WHEN a user deletes a draft, THE DraftManager SHALL remove it from the "drafts" object store permanently

---

### Requirement 4: Pending Operation Queue Management

**User Story:** As a system, I want to maintain a queue of pending operations (create, update, delete) on reports, so that when the user comes back online, all offline changes are queued and ready for synchronization.

#### Acceptance Criteria

1. WHEN a user creates a report while offline, THE OperationQueue SHALL create a pending "create" operation and add it to the queue with a unique operation ID and timestamp
2. WHEN a user modifies a report while offline, THE OperationQueue SHALL create a pending "update" operation and append it to the queue
3. WHEN a user deletes a report while offline, THE OperationQueue SHALL create a pending "delete" operation and add it to the queue
4. WHEN an operation is added to the queue, THE OperationQueue SHALL persist it to the "operations" object store to ensure it survives browser closure
5. WHEN retrieving the operation queue, THE OperationQueue SHALL return all pending operations in FIFO (first-in-first-out) order
6. WHEN an operation is successfully synchronized with the server (Stage 6), THE OperationQueue SHALL remove it from the queue and the "operations" store
7. WHEN the operation queue is queried, THE OperationQueue SHALL return the count of pending operations

---

### Requirement 5: Sync Metadata Tracking

**User Story:** As a system, I want to track synchronization metadata for each report, so that the synchronization engine (Stage 6) can detect conflicts and manage version reconciliation.

#### Acceptance Criteria

1. WHEN a report is stored locally, THE MetadataManager SHALL store associated sync metadata in the "metadata" object store including: reportId, local_version_number (starting at 1), server_version_number (starting at 0), last_synced_at (timestamp), syncStatus ("pending_initial_sync" or "in_sync")
2. WHEN a report is modified locally, THE MetadataManager SHALL increment the local_version_number by 1
3. WHEN querying sync metadata, THE MetadataManager SHALL return metadata for all reports or for a specific report by reportId
4. WHEN a report's sync status changes, THE MetadataManager SHALL update the syncStatus field in the metadata store
5. WHEN marking a report as requiring attention (e.g., potential conflict), THE MetadataManager SHALL set a "conflict_detected" flag in the metadata

---

### Requirement 6: Offline Report Creation

**User Story:** As a field worker, I want to create new reports while offline, and have them automatically queued for submission when I come back online.

#### Acceptance Criteria

1. WHEN the user is offline and creates a report, THE ReportCreationService SHALL allow report creation with all required fields (title, description, priority, location)
2. WHEN a report is created offline, THE ReportCreationService SHALL generate a unique client-side ID using UUID v4
3. WHEN a report is created offline, THE ReportCreationService SHALL save it to the "reports" object store with createdAt timestamp set to the current time
4. WHEN a report is created offline, THE ReportCreationService SHALL create a pending "create" operation in the operation queue
5. WHEN a report is created offline, THE ReportCreationService SHALL create sync metadata with local_version_number = 1 and syncStatus = "pending_initial_sync"
6. WHEN the user views the report list while offline, THE ReportCreationService SHALL display all locally created reports alongside synchronized reports
7. WHEN the user is online, THE ReportCreationService SHALL display a pending badge or indicator on offline-created reports awaiting synchronization

---

### Requirement 7: Offline Report Editing

**User Story:** As a field worker, I want to edit reports while offline and have my changes persist locally and be queued for synchronization.

#### Acceptance Criteria

1. WHEN the user edits a report while offline, THE ReportEditService SHALL update the report in the "reports" object store with the new field values
2. WHEN a report is edited offline, THE ReportEditService SHALL create a pending "update" operation in the operation queue containing the changed fields and their new values
3. WHEN a report is edited offline, THE ReportEditService SHALL increment the local_version_number in the metadata store
4. WHEN a report is edited multiple times while offline, THE ReportEditService SHALL create a separate pending operation for each edit
5. WHEN saving an edited report offline, THE ReportEditService SHALL update the report's updatedAt timestamp to the current time
6. WHEN a report has pending edits, THE ReportEditService SHALL display a "pending changes" indicator to the user showing the last edit time
7. WHEN validating edits, THE ReportEditService SHALL enforce the same validation rules as online editing (title 10-200 chars, description 20-2000 chars, valid priority and status values) and aggregate validation errors to report all at once

---

### Requirement 8: Data Persistence Across Browser Sessions

**User Story:** As a user, I want all my offline data to persist when I close the browser and reopen the application, so that I do not lose any work.

#### Acceptance Criteria

1. WHEN the user closes the browser while offline, THE PersistenceLayer SHALL retain all reports, drafts, operations, and metadata in IndexedDB
2. WHEN the user reopens the application after closing the browser, THE PersistenceLayer SHALL restore all previously stored data to the in-memory application state
3. WHEN the user refreshes the page while offline, THE PersistenceLayer SHALL retain all reports, drafts, and pending operations
4. WHEN the application initializes after a page refresh, THE PersistenceLayer SHALL load all data from IndexedDB within 2 seconds
5. WHEN the PersistenceLayer detects IndexedDB is unavailable, THE ApplicationInitializer SHALL allow read-only viewing but block create/edit/delete operations

---

### Requirement 9: Web Manifest for PWA Support

**User Story:** As a user, I want to install the FieldTracks application on my device as a progressive web app, so that I have a native app-like experience with offline support.

#### Acceptance Criteria

1. WHEN the application loads, THE Server SHALL serve a valid Web Manifest file at `/manifest.json` with the required properties: name, short_name, description, start_url, display mode ("standalone" or "minimal-ui"), background_color, theme_color
2. WHEN the Web Manifest is loaded, THE HtmlHead SHALL reference the manifest in a `<link>` tag with rel="manifest"
3. WHEN the manifest is provided, THE ManifestGenerator SHALL include an array of application icons with specific sizes (192px, 512px, any) which are mandatory regardless of total icon count
4. WHEN the application is installed, THE PwaManager SHALL use the display mode from the manifest to control how the app appears (fullscreen, standalone, or with minimal UI)
5. WHEN the user installs the app, THE PwaManager SHALL use the theme_color from the manifest for the browser UI chrome and address bar

---

### Requirement 10: Service Worker Registration and Activation

**User Story:** As a system, I want a service worker to be installed when the application loads, so that offline functionality and asset caching are available.

#### Acceptance Criteria

1. WHEN the application loads in a browser that supports service workers, THE ServiceWorkerManager SHALL attempt to register the service worker from `/service-worker.js`
2. WHEN service worker registration is successful, THE ServiceWorkerManager SHALL log the registration and activate offline functionality
3. WHEN the browser does not support service workers, THE ServiceWorkerManager SHALL continue application execution without offline features
4. WHEN a new version of the service worker is deployed, THE ServiceWorkerManager SHALL detect the update and prompt the user to refresh the application
5. WHEN the service worker is activated, THE ServiceWorkerManager SHALL initialize the cache storage and prepare for fetch event handling

---

### Requirement 11: Static Asset Caching Strategy

**User Story:** As a user, I want the application's static assets (JavaScript, CSS, images) to be cached, so that the application loads quickly even with slow or no internet connection.

#### Acceptance Criteria

1. WHEN the application first loads, THE ServiceWorker SHALL cache all required static assets (app bundle, CSS files, vendor libraries, images) in browser cache storage
2. WHEN a resource is requested while offline, THE ServiceWorker SHALL return the cached version if available
3. WHEN a resource request fails due to network error, THE ServiceWorker SHALL fall back to the cached version
4. WHEN the application is online and a resource is requested, THE ServiceWorker SHALL use a network-first strategy for HTML files (taking precedence regardless of versioning) and cache-first strategy for versioned assets
5. WHEN cached assets are outdated after a deployment, THE ServiceWorker SHALL automatically refresh the cache when the service worker version changes
6. WHEN cache storage is full or exceeds 50MB, THE ServiceWorker SHALL remove the oldest cached assets to make space for new ones

---

### Requirement 12: Online/Offline Status Detection

**User Story:** As a user, I want the application to accurately detect my online/offline status and reflect it throughout the application, so that I know whether my actions are synced or pending.

#### Acceptance Criteria

1. WHEN the application loads, THE NetworkStatusMonitor SHALL query the browser's Network Status API (`navigator.onLine`) to determine initial connectivity status
2. WHEN the network connection is established, THE NetworkStatusMonitor SHALL listen for the browser's `online` event and update the application state to "online"
3. WHEN the network connection is lost, THE NetworkStatusMonitor SHALL listen for the browser's `offline` event and update the application state to "offline"
4. WHEN the online/offline status changes, THE NetworkStatusMonitor SHALL emit an event that UI components can subscribe to for status updates
5. WHEN the application is offline, THE UI SHALL display a prominent status indicator (e.g., red banner, offline icon) on every page
6. WHEN the application comes back online, THE UI SHALL update the status indicator to show "online" status and trigger any pending synchronization operations (Stage 6)
7. WHEN the user's connection is intermittent (connects and disconnects rapidly), THE NetworkStatusMonitor SHALL debounce status changes by 1 second to prevent UI flickering

---

### Requirement 13: Online/Offline Status Indicator UI Component

**User Story:** As a user, I want a clear visual indicator of whether the application is online or offline, so that I can understand whether my actions will sync immediately or be queued.

#### Acceptance Criteria

1. WHEN the application is online, THE StatusIndicator SHALL display "Online" with a green indicator icon
2. WHEN the application is offline, THE StatusIndicator SHALL display "Offline" with a red indicator icon
3. WHEN the application is offline, THE StatusIndicator SHALL show the count of pending operations (e.g., "Offline - 3 pending changes")
4. WHEN the status indicator is clicked, THE StatusIndicator SHALL display a tooltip or modal showing: current status, time offline, count of pending changes, and when pending changes will sync
5. WHEN there are pending operations, THE StatusIndicator SHALL display a badge with the operation count on the status icon
6. WHEN the application transitions from offline to online, THE StatusIndicator SHALL animate the transition (e.g., fade or slide) to draw user attention
7. WHEN the user is offline and creating a new report, THE CreateReportPage SHALL display a warning that the report will be queued for synchronization

---

### Requirement 14: Pending Operations Counter Display

**User Story:** As a user, I want to see how many pending operations (offline changes) are waiting to be synchronized, so that I know what will be synchronized when I come back online.

#### Acceptance Criteria

1. WHEN the application is offline or has pending operations, THE OperationCounterDisplay SHALL show the number of pending operations in a badge or counter element
2. WHEN a new operation is added to the queue, THE OperationCounterDisplay SHALL increment the counter immediately
3. WHEN an operation is successfully synchronized, THE OperationCounterDisplay SHALL decrement the counter
4. WHEN the counter reaches zero, THE OperationCounterDisplay SHALL hide the pending operations badge
5. WHEN the user views the pending operations, THE OperationsList SHALL display each pending operation with: operation type (create/update/delete), affected report title, operation timestamp, and status ("queued" becomes "pending_retry" only after a sync attempt fails and is scheduled for retry)

---

### Requirement 15: Offline Testing Support - Network Simulation

**User Story:** As a developer, I want to easily test offline functionality by simulating network conditions, so that I can verify the application behaves correctly in offline and intermittent connectivity scenarios.

#### Acceptance Criteria

1. WHEN the application is in development mode, THE DebugPanel SHALL provide controls to simulate offline conditions (toggle offline state manually)
2. WHEN the developer toggles offline mode, THE DebugPanel SHALL immediately set the application state to offline regardless of actual network connectivity
3. WHEN in simulated offline mode, THE UI SHALL display "Offline (Simulated)" to indicate this is not actual network status
4. WHEN the developer toggles simulated offline mode off, THE DebugPanel SHALL restore normal network status detection
5. WHEN the developer is testing offline scenarios, THE DebugPanel SHALL allow manual control of pending operations (add test operations, clear queue, mark as synced)
6. WHEN in development mode, THE ConsoleLogging SHALL output debug information when: operations are queued, IndexedDB is accessed, service worker events occur, and status changes happen

---

### Requirement 16: Offline Error Handling and User Feedback

**User Story:** As a user, I want clear, helpful error messages when operations fail offline or when there are storage issues, so that I understand what went wrong and what actions to take.

#### Acceptance Criteria

1. WHEN a report creation fails while offline (e.g., validation error), THE ErrorHandler SHALL display the validation error to the user and NOT add the operation to the queue
2. WHEN IndexedDB write operations fail (e.g., quota exceeded), THE ErrorHandler SHALL display a user-friendly message: "Unable to save locally. Device storage may be full. Please free up space and try again."
3. WHEN IndexedDB read operations fail, THE ErrorHandler SHALL log the error and attempt to continue with in-memory data, displaying: "Some offline data may be unavailable. Please refresh the page."
4. WHEN a report cannot be created offline due to storage quota, THE ErrorHandler SHALL suggest clearing old drafts or deleting unneeded local reports
5. WHEN the user attempts to sync while offline (Stage 6), THE ErrorHandler SHALL display: "You are currently offline. Changes will sync automatically when you come back online."
6. WHEN an operation is marked as failing (Stage 6 conflict), THE ErrorHandler SHALL display a notification with the report title and options to view details or retry

---

### Requirement 17: Local Storage Quota Management

**User Story:** As a system, I want to monitor and manage IndexedDB storage quota, so that the application does not exceed the user's available storage and provides helpful feedback.

#### Acceptance Criteria

1. WHEN the application initializes, THE StorageManager SHALL query the browser's Storage API to determine available and used quota
2. WHEN the user adds a report or operation to storage, THE StorageManager SHALL check if adding the data would exceed 80% of available quota, allow the add to proceed, and only log a warning
3. WHEN the application exceeds 90% of available quota, THE StorageManager SHALL display a warning to the user: "Local storage is nearly full. Consider syncing changes or clearing old data."
4. WHEN IndexedDB write operations fail with a QuotaExceededError, THE StorageManager SHALL catch the error and display a user-friendly message
5. WHEN storage quota is exceeded, THE StorageManager SHALL provide suggestions to free space (clear drafts, archive old reports, sync pending changes)
6. WHEN querying storage usage, THE DebugPanel SHALL display: total quota, used storage, number of reports, number of drafts, and number of pending operations

---

### Requirement 18: Draft Auto-Save Implementation

**User Story:** As a user, I want my draft reports to be automatically saved periodically, so that I do not lose work if the browser crashes or I accidentally close the tab.

#### Acceptance Criteria

1. WHEN a user is editing a draft report, THE DraftAutoSave SHALL automatically save the draft every 30 seconds if any changes have been made since the last save
2. WHEN the auto-save occurs, THE DraftAutoSave SHALL update the draft in the "drafts" object store with the current form state
3. WHEN auto-save completes successfully, THE DraftAutoSave SHALL update an in-form timestamp showing "Last saved: now" or "Last saved: 2 minutes ago"
4. WHEN auto-save fails (e.g., due to storage quota), THE DraftAutoSave SHALL display a warning to the user and attempt again after 5 seconds
5. WHEN the user manually saves a draft, THE DraftAutoSave SHALL immediately save and reset the auto-save timer
6. WHEN the user submits a draft as a report, THE DraftAutoSave SHALL require atomic/ordered handling: stop the auto-save timer before or together with draft removal so no auto-save can fire after submission

---

### Requirement 19: Report Conflict Metadata Preparation

**User Story:** As a system, I want to prepare conflict detection metadata during offline operations, so that the synchronization engine (Stage 6) can efficiently detect and resolve conflicts.

#### Acceptance Criteria

1. WHEN a report is created or modified offline, THE ConflictMetadataManager SHALL store the edited report's local_version_number and timestamp in the operation
2. WHEN multiple offline edits are made to the same report, THE ConflictMetadataManager SHALL store each edit operation with the incrementing local_version_number
3. WHEN a report is queued for synchronization, THE ConflictMetadataManager SHALL include in the operation metadata: last_known_server_version_number, local_changes_hash, timestamp_of_edit
4. WHEN querying operations ready for sync, THE ConflictMetadataManager SHALL return operations sorted by report ID and local_version_number to maintain operation order
5. WHEN a report has conflicting local and server changes (detected in Stage 6), THE ConflictMetadataManager SHALL mark the report's sync metadata with "conflict_detected" = true

---

### Requirement 20: Persistence Layer API Specification

**User Story:** As a developer, I want a well-defined persistence layer API, so that application code can interact with offline storage consistently and reliably.

#### Acceptance Criteria

1. THE PersistenceLayer SHALL provide these methods for Reports: `createReport(report)`, `readReport(reportId)`, `updateReport(report)`, `deleteReport(reportId)`, `getAllReports()`, `getReportsByUserId(userId)`, `getReportsByStatus(status)`
2. THE PersistenceLayer SHALL provide these methods for Drafts: `createDraft(draft)`, `readDraft(draftId)`, `updateDraft(draft)`, `deleteDraft(draftId)`, `getAllDrafts()`, `getDraftsByUserId(userId)`
3. THE PersistenceLayer SHALL provide these methods for Operations: `addOperation(operation)`, `getOperations()`, `removeOperation(operationId)`, `clearOperations()`, `getOperationCount()`
4. THE PersistenceLayer SHALL provide these methods for Metadata: `createMetadata(reportId, metadata)`, `readMetadata(reportId)`, `updateMetadata(metadata)`, `getAllMetadata()`
5. WHEN any PersistenceLayer method is called, THE PersistenceLayer SHALL return a Promise that resolves with the result or rejects with an error
6. WHEN multiple operations occur simultaneously, THE PersistenceLayer SHALL handle concurrency correctly using IndexedDB transaction semantics (no data loss or corruption)

---

### Requirement 21: PWA Offline Page (Optional - UX Enhancement)

**User Story:** As a user, I want to see a helpful offline page instead of a blank screen if I open a URL I haven't visited before while offline, so that I understand why the page isn't loading.

#### Acceptance Criteria

1. WHERE offline support is enabled, WHEN a user navigates to an uncached page while offline, THE ServiceWorker SHALL serve a custom offline page
2. WHEN the offline page is served, THE OfflinePageContent SHALL display: a message explaining the user is offline, a list of available cached pages/features, and instructions to come back online or navigate to cached pages
3. WHEN the user comes back online, THE UI SHALL redirect to the originally requested page if the user refreshes

---

### Requirement 22: IndexedDB Index Specification

**User Story:** As a system, I want efficient querying of local data using appropriate indexes, so that queries return results quickly even with large amounts of offline data.

#### Acceptance Criteria

1. WHEN the "reports" object store is created, THE IndexCreator SHALL create indexes on: "id", "createdAt", "userId", "status", "syncStatus"
2. WHEN the "drafts" object store is created, THE IndexCreator SHALL create indexes on: "id", "createdAt", "userId"
3. WHEN the "operations" object store is created, THE IndexCreator SHALL create indexes on: "id", "createdAt", "reportId", "operationType"
4. WHEN the "metadata" object store is created, THE IndexCreator SHALL create indexes on: "reportId", "syncStatus"
5. WHEN querying data using an indexed field, THE PersistenceLayer SHALL utilize the index to return results within 100ms for typical datasets (< 10,000 reports)

---

### Requirement 23: Application Initialization Sequence

**User Story:** As a system, I want a well-defined initialization sequence that sets up offline functionality on application startup, so that all offline features are ready before the user interacts with the app.

#### Acceptance Criteria

1. WHEN the application starts, THE ApplicationInitializer SHALL execute this sequence: (1) Initialize IndexedDB, (2) Register Service Worker, (3) Detect network status, (4) Load persisted data from storage, (5) Initialize UI components, (6) Display any notifications (e.g., pending operations)
2. WHEN initialization completes successfully, THE ApplicationInitializer SHALL display the main application UI
3. WHEN any initialization step fails (e.g., IndexedDB unavailable), THE ApplicationInitializer SHALL display an error message and allow the user to continue with limited functionality
4. WHEN initialization takes longer than 5 seconds, THE ApplicationInitializer SHALL display a loading indicator to prevent perceived application hang

---

### Requirement 24: Browser Compatibility and Fallbacks

**User Story:** As a user, I want the application to work in older browsers that don't support all PWA features, so that I can use the app even if I cannot install it.

#### Acceptance Criteria

1. WHEN the browser does not support IndexedDB, THE ApplicationInitializer SHALL display a warning and attempt to use in-memory storage as a fallback (data will not persist across browser closes)
2. WHEN the browser does not support Service Workers, THE ApplicationInitializer SHALL continue application execution without offline support, displaying a notification
3. WHEN the browser does not support the Web Manifest, THE PwaManager SHALL skip manifest processing and continue with standard web app behavior
4. WHEN the browser does not support the Navigation API or other modern features, THE ApplicationInitializer SHALL use polyfills or fallbacks where appropriate
5. WHEN any feature is unavailable, THE UI SHALL gracefully degrade and display appropriate messaging (e.g., "Offline features are not available in your browser")

---

## Stage 6: Automatic Synchronization and Conflict Resolution

### Stage 6 Introduction

Stage 6 builds upon Stage 5's offline-first foundation to implement automatic synchronization of pending operations with the server and sophisticated conflict detection and resolution. This stage handles network restoration events, manages a persistent synchronization queue with retry logic, prevents duplicates through idempotency keys and client-generated UUIDs, handles interrupted synchronizations gracefully, detects and resolves conflicts using optimistic concurrency control with version numbers, supports post-submission edits, and provides a comprehensive sync dashboard for user visibility into synchronization status.

### Glossary Extensions (Stage 6)

- **Idempotency Key**: A unique identifier (UUID) assigned to each operation to prevent duplicate processing if the same operation is sent multiple times to the server
- **Automatic Synchronization**: The process of automatically queuing and transmitting pending operations to the server when connectivity is detected
- **Synchronization Queue**: A persistent data structure storing operations waiting to be sent to the server, with retry logic and exponential backoff
- **Operation ID**: A unique identifier (UUID) assigned to each pending operation to track and acknowledge it
- **Idempotency Token**: An alternative term for Idempotency Key; both terms are used interchangeably to describe duplicate prevention identifiers
- **Report UUID**: A client-generated unique identifier (UUID v4) assigned to reports at creation time to prevent server duplicate creation
- **Server Acknowledgment**: Confirmation from the server that an operation was received and successfully processed
- **Exponential Backoff**: A retry strategy where the delay between retry attempts increases exponentially (e.g., 1s, 2s, 4s, 8s, 16s)
- **Synchronization Lock**: A mechanism preventing concurrent synchronization operations to ensure only one sync process runs at a time
- **Sync Progress**: Metrics tracking the number of operations syncing, completed, failed, and remaining
- **Optimistic Concurrency Control**: Detecting conflicts based on version numbers rather than locking records before modification
- **Version Number**: A counter tracking how many times a report has been modified (local_version_number on client, server_version_number on server)
- **Conflict Detection**: Identification of situations where both local and server versions of a report have diverged (different version numbers or content)
- **Conflict Resolution**: The process of reconciling differences between conflicting report versions, choosing which version to keep or merging changes
- **Stale Edit**: An edit attempt to a report whose server version has been modified by another user since the local version was last synchronized
- **Edit History**: A log of all edits made to a report, including timestamp, editor, change description, and reason
- **Conflict Dashboard**: UI component displaying pending, syncing, synchronized, failed, and conflicted reports with sync controls and progress information
- **Retry Control**: Manual intervention allowing users to retry failed synchronization operations
- **Network Restoration**: Detection of internet connectivity being re-established after a period of disconnection
- **Sync Metadata Update**: The process of updating local sync metadata (server version, last sync timestamp) after successful synchronization
- **Acknowledged Operation**: An operation that the server has confirmed receiving and processing successfully

---

## Stage 6 Requirements

### Requirement 25: Detect Network Restoration

**User Story:** As a user, I want the application to detect when my internet connection is restored, so that synchronization begins automatically without requiring manual action.

#### Acceptance Criteria

1. WHEN the application transitions from offline to online (detected via browser `online` event), THE SyncOrchestrator SHALL emit a "network_restored" event
2. WHEN network is restored and there are pending operations, THE SyncOrchestrator SHALL automatically initiate synchronization within 2 seconds of network restoration
3. WHEN the browser detects network restoration, THE NetworkStatusMonitor SHALL verify actual server availability by sending a lightweight health check request to the server within 500ms
4. IF the health check request succeeds, THE SyncOrchestrator SHALL mark the application as "online" and begin synchronization
5. IF the health check request fails (timeout or error), THE SyncOrchestrator SHALL keep the application state as "offline" and retry the health check after 5 seconds

---

### Requirement 26: Synchronization on Application Startup

**User Story:** As a user, I want synchronization to begin automatically when I open the application, so that my pending changes are submitted to the server immediately if I am online.

#### Acceptance Criteria

1. WHEN the application loads and the user is online, THE SyncOrchestrator SHALL check for pending operations within the ApplicationInitializer
2. WHEN the application initializes and pending operations exist, THE SyncOrchestrator SHALL automatically begin synchronization within 1 second of initialization completing
3. WHEN pending operations are found during app startup, THE SyncOrchestrator SHALL display a notification: "Syncing your changes..." to the user
4. WHEN synchronization completes during app startup, THE SyncOrchestrator SHALL update the notification to show completion status (success or failures)
5. WHEN there are no pending operations, THE SyncOrchestrator SHALL skip synchronization initialization and proceed normally

---

### Requirement 27: Synchronization on Browser Tab Activation

**User Story:** As a user, I want synchronization to resume when I switch back to the FieldTracks tab after being in another tab, so that changes sync immediately when I return.

#### Acceptance Criteria

1. WHEN the application loses focus (user switches to another tab), THE VisibilityMonitor SHALL listen for the browser's `visibilitychange` event
2. WHEN the browser tab regains focus (user switches back to FieldTracks), THE VisibilityMonitor SHALL emit a "tab_activated" event
3. WHEN the tab is activated and the user is online with pending operations, THE SyncOrchestrator SHALL automatically initiate synchronization within 1 second
4. WHEN synchronization is already in progress during tab activation, THE SyncOrchestrator SHALL continue without interruption
5. WHEN the tab is activated but the user is offline, THE SyncOrchestrator SHALL skip synchronization and continue normally

---

### Requirement 28: Manual Synchronization Trigger

**User Story:** As a user, I want to manually trigger synchronization of my pending changes, so that I can ensure my changes are submitted immediately if I prefer not to wait for automatic sync.

#### Acceptance Criteria

1. WHEN there are pending operations, THE UI SHALL display a "Sync Now" button in the status indicator or pending operations panel
2. WHEN the user clicks "Sync Now", THE SyncOrchestrator SHALL immediately initiate synchronization if not already in progress
3. WHEN the user is offline and clicks "Sync Now", THE SyncOrchestrator SHALL display a message: "You are offline. Changes will sync automatically when connection is restored."
4. WHEN synchronization is already in progress, THE UI SHALL disable the "Sync Now" button and display "Syncing..." status
5. WHEN manual sync completes, THE UI SHALL update to show the result (success, partial success, or all failures with error details)

---

### Requirement 29: Persistent Synchronization Queue with Operation IDs

**User Story:** As a system, I want to maintain a persistent queue of pending operations, each with a unique operation ID, so that operations can be tracked and acknowledged by the server.

#### Acceptance Criteria

1. WHEN a report is created, updated, or deleted offline, THE OperationQueue SHALL create an operation object with: operationId (UUID v4), operationType ("create"|"update"|"delete"), reportId, reportData, operationTimestamp, and queuedAt timestamp
2. WHEN an operation is added to the queue, THE OperationQueue SHALL persist it to IndexedDB before returning success to the caller
3. WHEN the application retrieves pending operations, THE OperationQueue SHALL return them in FIFO (insertion) order, maintaining the exact sequence they were created
4. WHEN querying pending operations, THE OperationQueue SHALL return: [{ operationId, operationType, reportId, reportData, operationTimestamp, queuedAt, status }]
5. WHEN an operation is queued, THE OperationQueue SHALL mark its status as "queued" until it is sent to the server

---

### Requirement 30: Idempotency Keys in API Requests

**User Story:** As a system, I want to include idempotency keys in API requests to the server, so that duplicate requests are detected and not processed twice.

#### Acceptance Criteria

1. WHEN preparing to send an operation to the server, THE SyncClient SHALL include an `Idempotency-Key` header containing the operationId (UUID)
2. WHEN the server receives a request with an `Idempotency-Key` header, THE Server SHALL check if a request with this key was already processed
3. IF the idempotency key matches a previous successful request, THE Server SHALL return the previous successful response without re-processing the operation
4. WHEN including idempotency keys, THE SyncClient SHALL include them in all create, update, and delete requests
5. WHEN a request fails with a 5xx error, THE SyncClient SHALL retry the request with the same `Idempotency-Key` to allow the server to recognize it as a retry attempt

---

### Requirement 31: Client-Generated UUIDs for Reports

**User Story:** As a system, I want reports created offline to have UUIDs generated by the client, so that the server can recognize which offline-created reports correspond to which synced reports.

#### Acceptance Criteria

1. WHEN a report is created offline, THE ReportCreationService SHALL generate a UUID v4 and assign it as the report's `clientId` field
2. WHEN the report is later synchronized with the server, THE SyncClient SHALL send the `clientId` to the server
3. WHEN the server receives a report with a `clientId`, THE Server SHALL store this mapping to link the offline report to the server-generated record
4. WHEN querying the report after synchronization, THE LocalReportStore SHALL be updated with the server-assigned `serverId` while retaining the original `clientId`
5. WHEN multiple reports are created offline with the same data, EACH report SHALL receive a unique UUID, ensuring no duplicate reports can be created even with identical content

---

### Requirement 32: Unique Database Constraints for Duplicate Prevention

**User Story:** As a system, I want the server database to enforce unique constraints, so that duplicate reports cannot be created even if idempotency detection fails.

#### Acceptance Criteria

1. WHEN a new report is created on the server, THE Database SHALL create a unique constraint on the `clientId` field for offline-created reports
2. WHEN duplicate reports with the same `clientId` are submitted (e.g., due to retry), THE Database SHALL reject the duplicate with a unique constraint violation
3. WHEN the server receives a request with an existing `clientId`, THE Server SHALL recognize this as a duplicate and return the existing report without creating a new one
4. WHEN inserting a report without a `clientId` (created online), THE Database SHALL allow the insert and auto-assign a server ID
5. WHEN querying reports by `clientId`, THE Database SHALL use an index to return the report within 100ms

---

### Requirement 33: Server-Side Duplicate Request Recognition

**User Story:** As a system, I want the server to recognize and handle duplicate requests gracefully, so that retries due to network failures do not create duplicate data.

#### Acceptance Criteria

1. WHEN the server receives a request with an `Idempotency-Key` header, THE Server SHALL check if a request with this key was successfully processed within the last 24 hours
2. WHEN a duplicate request is detected (same `Idempotency-Key`), THE Server SHALL return the same response status code and body as the original request without re-processing
3. WHEN tracking idempotent requests, THE Server SHALL store: idempotencyKey, operationType, reportId, responseStatus, responseBody, and expirationTime (24 hours from creation)
4. WHEN idempotent request data expires after 24 hours, THE Server SHALL delete the entry and treat subsequent requests with the same key as new requests
5. WHEN a request is marked as duplicate/retry, THE Server SHALL return a 200 status code with the previous successful response data

---

### Requirement 34: Retry Mechanism with Exponential Backoff

**User Story:** As a system, I want failed synchronization operations to be retried with exponential backoff, so that temporary server issues are handled gracefully without overwhelming the server.

#### Acceptance Criteria

1. WHEN a synchronization request fails with a network error or 5xx status, THE RetryStrategy SHALL mark the operation as "pending_retry" and schedule a retry
2. WHEN scheduling a retry, THE RetryStrategy SHALL calculate the delay as: 2^(retryAttempt) seconds, with a maximum of 300 seconds (5 minutes) and jitter of +/- 10%
3. WHEN retrying failed operations, THE RetryStrategy SHALL:
   - Retry 1 after 1-2 seconds
   - Retry 2 after 2-4 seconds  
   - Retry 3 after 4-8 seconds
   - Retry 4 after 8-16 seconds
   - Retry 5 after 16-32 seconds
   - Then continue with increasing delays up to 5 minutes
4. WHEN an operation has been retried 10 times and continues to fail, THE RetryStrategy SHALL mark the operation as "failed" and stop retrying
5. WHEN retrying an operation, THE RetryStrategy SHALL include the same `Idempotency-Key` as the original request
6. WHEN an operation is marked as "failed", THE UI SHALL display it in the sync dashboard with error details and manual retry controls

---

### Requirement 35: Synchronization Locking to Prevent Concurrent Syncs

**User Story:** As a system, I want to prevent multiple synchronization processes from running concurrently, so that operations are processed in order and sync state remains consistent.

#### Acceptance Criteria

1. WHEN synchronization is initiated, THE SyncOrchestrator SHALL acquire a synchronization lock before beginning to process operations
2. IF a synchronization lock is already held, THE SyncOrchestrator SHALL queue the synchronization request and wait for the current sync to complete
3. WHEN synchronization completes (success or failure), THE SyncOrchestrator SHALL release the synchronization lock and process any queued sync requests
4. WHEN a synchronization lock is held, THE UI SHALL display the application state as "syncing" and disable manual sync triggers
5. WHEN the browser is closed or the page is unloaded during synchronization, THE SyncOrchestrator SHALL release the lock within 5 seconds to prevent deadlock

---

### Requirement 36: Server Acknowledgments of Operations

**User Story:** As a system, I want the server to acknowledge successful operation processing, so that the client knows which operations have been safely persisted.

#### Acceptance Criteria

1. WHEN the server successfully processes an operation, THE Server SHALL return a 200 or 201 status code with an acknowledgment response containing: operationId, reportId, serverId (for creates), newVersion, and timestamp
2. WHEN the client receives a 200/201 response with an operationId, THE SyncClient SHALL mark the operation as "acknowledged" in the queue
3. WHEN an operation is acknowledged, THE SyncClient SHALL update the local report's server version number with the value from the server response
4. WHEN an operation receives a server error (4xx status other than 429, or 5xx), THE SyncClient SHALL NOT remove it from the queue and shall schedule a retry
5. WHEN the client receives a 429 (too many requests) response, THE SyncClient SHALL back off and retry after a server-specified delay (from Retry-After header or default 60 seconds)

---

### Requirement 37: Tracking Synchronization Progress

**User Story:** As a user, I want to see real-time progress of synchronization, so that I know how many operations are pending, being synced, completed, and failed.

#### Acceptance Criteria

1. WHEN synchronization is in progress, THE SyncProgressTracker SHALL track and update: totalOperations, completedOperations, failedOperations, currentlyProcessing
2. WHEN an operation completes successfully, THE SyncProgressTracker SHALL increment completedOperations and update the progress percentage
3. WHEN an operation fails, THE SyncProgressTracker SHALL increment failedOperations and mark the operation for retry
4. WHEN synchronization completes, THE SyncProgressTracker SHALL calculate final statistics: successCount, failureCount, totalTime
5. WHEN querying sync progress, THE SyncProgressTracker SHALL return: { totalOperations, completedOperations, failedOperations, progressPercentage, estimatedTimeRemaining, currentOperation }

---

### Requirement 38: Queue Persistence Across Browser Sessions

**User Story:** As a system, I want the synchronization queue to persist across browser sessions, so that pending operations are not lost if the user closes the browser.

#### Acceptance Criteria

1. WHEN an operation is added to the queue, THE OperationQueue SHALL persist it to the "operations" IndexedDB object store before marking it as queued
2. WHEN the browser is closed and reopened, THE OperationQueue SHALL automatically reload all pending operations from IndexedDB
3. WHEN restoring operations from IndexedDB, THE OperationQueue SHALL maintain their original order (FIFO)
4. WHEN an operation has status "queued" or "pending_retry", THE OperationQueue SHALL attempt to sync it when the app reopens and user is online
5. WHEN an operation has status "acknowledged", THE OperationQueue SHALL remove it from the queue during restoration

---

### Requirement 39: Handle Disconnection During Synchronization

**User Story:** As a system, I want to handle network disconnections that occur mid-synchronization gracefully, so that operations are not lost and sync can resume cleanly.

#### Acceptance Criteria

1. WHEN a network disconnection occurs during synchronization, THE SyncClient SHALL detect the disconnection (network error or timeout >30 seconds)
2. WHEN a sync operation is interrupted by disconnection, THE SyncClient SHALL immediately halt the current sync attempt
3. WHEN halting sync due to disconnection, THE SyncClient SHALL release the synchronization lock to allow retry on reconnection
4. WHEN sync is interrupted, THE SyncClient SHALL mark in-flight operations as "pending_retry" (not "acknowledged" and not "queued")
5. WHEN connectivity is restored and in-flight operations exist, THE SyncOrchestrator SHALL resume synchronization with the pending_retry operations

---

### Requirement 40: Preserve Acknowledged Operations on Interruption

**User Story:** As a system, I want to ensure that operations already acknowledged by the server are never re-sent even if synchronization is interrupted, so that no duplicate operations occur.

#### Acceptance Criteria

1. WHEN the server acknowledges an operation (returns success status), THE SyncClient SHALL update the operation status to "acknowledged" in IndexedDB BEFORE releasing the lock
2. WHEN a sync is interrupted, THE SyncClient SHALL NOT retry operations marked as "acknowledged" even if no confirmation response was fully received
3. WHEN restoring sync state from a previous session, THE SyncClient SHALL skip all "acknowledged" operations and only retry "pending_retry" operations
4. WHEN removing acknowledged operations, THE SyncClient SHALL batch delete them from the queue every 100 operations or every 30 seconds to avoid blocking

---

### Requirement 41: Conflict Detection Using Version Numbers

**User Story:** As a system, I want to detect conflicts using optimistic concurrency control with version numbers, so that I can identify when local and server versions have diverged.

#### Acceptance Criteria

1. WHEN a report is created, THE System SHALL initialize local_version_number = 1 and server_version_number = 0
2. WHEN a report is modified locally while offline, THE System SHALL increment local_version_number by 1
3. WHEN synchronizing an operation, THE SyncClient SHALL send both local_version_number and the last_known_server_version_number with the operation
4. WHEN the server processes an update operation, IF the server's current version number does NOT match last_known_server_version_number, THE Server SHALL return a 409 (Conflict) status code with current server version
5. WHEN a 409 conflict is received, THE ConflictResolver SHALL mark the operation as "conflicted" and fetch the current server version of the report

---

### Requirement 42: Preserve Both Versions on Conflict

**User Story:** As a system, I want to preserve both conflicting versions when a conflict is detected, so that no data is lost and users can review both versions to resolve the conflict.

#### Acceptance Criteria

1. WHEN a conflict is detected (409 response), THE ConflictResolver SHALL store the conflicted operation in a "conflicts" metadata section
2. WHEN storing a conflict, THE ConflictResolver SHALL preserve: localVersion (the conflicting local report), serverVersion (fetched from server), conflictDetectedAt timestamp, conflictReason ("concurrent_edit")
3. WHEN a conflict is detected, THE ConflictResolver SHALL NOT overwrite the local report with the server version; both remain in memory and storage
4. WHEN querying conflicted reports, THE System SHALL return both versions separately so the user can review differences
5. WHEN a report has a conflict, THE System SHALL prevent further local edits until the conflict is resolved (create a "conflicted" state)

---

### Requirement 43: Identify Conflicting Fields

**User Story:** As a system, I want to identify which specific fields are in conflict between local and server versions, so that users can resolve conflicts field-by-field.

#### Acceptance Criteria

1. WHEN a conflict is detected, THE ConflictAnalyzer SHALL compare local and server versions field-by-field
2. FOR each field in the report (title, description, priority, status, location, coordinates), THE ConflictAnalyzer SHALL determine if it differs between versions
3. WHEN identifying conflicts, THE ConflictAnalyzer SHALL return: { fieldName, localValue, serverValue, conflictType ("both_modified" | "server_modified_only" | "local_modified_only") }
4. WHEN displaying conflicts to the user, THE UI SHALL highlight conflicting fields and show side-by-side comparison of local vs. server values
5. WHEN a field was modified by only one side (local or server), THE System SHALL mark it as resolvable by accepting that version

---

### Requirement 44: Display Conflict Resolution Interface

**User Story:** As a user, I want a clear interface to resolve conflicts between my local changes and server changes, so that I can decide which version to keep or merge manually.

#### Acceptance Criteria

1. WHEN a conflict is detected, THE ConflictResolutionUI SHALL display a modal or panel showing: report title, local version details, server version details, conflicting fields with side-by-side comparison
2. WHEN displaying conflicts, THE ConflictResolutionUI SHALL show: timestamp of local changes, name of server modifier (if available), reason for each conflict
3. WHEN resolving conflicts, THE UI SHALL offer these options for each field: "Use Local", "Use Server", "Review Both"
4. WHEN the user selects "Use Local" for a field, THE System SHALL queue a new update operation with local value
5. WHEN the user selects "Use Server" for a field, THE System SHALL accept server value and fetch complete server report
6. WHEN all fields are resolved (all fields have a decision), THE UI SHALL display a "Save Resolution" button

---

### Requirement 45: Allow Authorized User to Resolve Conflicts

**User Story:** As a user with appropriate permissions, I want to resolve conflicts by choosing which version to keep, so that my work can proceed after a conflict.

#### Acceptance Criteria

1. WHEN a conflict is detected and pending resolution, THE System SHALL check if the current user has permission to resolve the conflict
2. IF the current user is the report creator, THE System SHALL allow conflict resolution
3. IF the current user is a Coordinator, THE System SHALL allow conflict resolution
4. IF the current user is neither the creator nor a Coordinator, THE System SHALL display: "You don't have permission to resolve this conflict. Contact the report creator or a coordinator."
5. WHEN the user clicks "Save Resolution", THE System SHALL queue a new synchronization operation with the resolved values and increment local_version_number

---

### Requirement 46: Record Conflict Resolution in Activity History

**User Story:** As a user, I want conflict resolutions to be recorded in the activity history, so that I can see which conflicts occurred and how they were resolved.

#### Acceptance Criteria

1. WHEN a conflict is resolved, THE ActivityLogger SHALL create an activity log entry with: timestamp, userId, reportId, activity_type: "conflict_resolved"
2. WHEN recording a conflict resolution, THE ActivityLogger SHALL store: { original_local_version, original_server_version, resolved_values, resolution_strategy, resolver_userId }
3. WHEN querying a report's activity history, THE System SHALL include conflict resolutions in the timeline
4. WHEN displaying conflict resolution details, THE UI SHALL show: "Conflict resolved by [user] on [date]. Local value used for: [fields]. Server value used for: [fields]."
5. WHEN exporting report history, THE System SHALL include all conflict resolutions in the export

---

### Requirement 47: Support Offline Edits After Submission

**User Story:** As a user, I want to continue editing a report offline even after it has been submitted to the server, so that I can keep improving my work.

#### Acceptance Criteria

1. WHEN a report is synchronized and acknowledged by the server, THE System SHALL mark it as "in_sync" but still allow local edits
2. WHEN a report that was synchronized is edited again locally, THE System SHALL create a new pending operation and queue it for synchronization
3. WHEN editing a synchronized report offline, THE System SHALL display a "pending changes" indicator on the report
4. WHEN multiple offline edits occur after submission, THE System SHALL create a separate operation for each edit, maintaining the operation sequence
5. WHEN a report has conflicting edits (local changes after server modification), THE System SHALL detect the conflict when sync is attempted

---

### Requirement 48: Prevent Stale Edits from Overwriting Newer Changes

**User Story:** As a system, I want to prevent stale edits from overwriting newer server changes, so that the most recent information is preserved.

#### Acceptance Criteria

1. WHEN preparing to sync an edit operation, THE SyncClient SHALL include the last_known_server_version_number from the report's metadata
2. WHEN the server processes an update, IF the report's server_version_number has incremented since last_known_server_version_number, THE Server SHALL return a 409 Conflict
3. WHEN a stale edit conflict is detected, THE System SHALL prevent the local change from overwriting the server version
4. WHEN a stale edit conflict occurs, THE System SHALL queue the conflicted operation and require user resolution before proceeding
5. WHEN resolving a stale edit, THE User SHALL be shown the current server version and asked whether to: apply local changes on top (requires re-applying), discard local changes, or merge manually

---

### Requirement 49: Track Edit History for Reports

**User Story:** As a user, I want to view the edit history of a report to see all changes made and by whom, so that I can understand how the report evolved.

#### Acceptance Criteria

1. WHEN a report is created or modified, THE EditHistoryTracker SHALL record: timestamp, userId, fieldName, previousValue, newValue, operation_type ("created"|"updated"|"deleted")
2. WHEN querying a report's edit history, THE System SHALL return all edits in chronological order with full details
3. WHEN a report is synchronized with the server, THE System SHALL retrieve the server's edit history and merge it with local edits
4. WHEN displaying edit history, THE UI SHALL show: editor name, timestamp, fields changed, and inline diff of values
5. WHEN an operation is retried or fails, THE EditHistoryTracker SHALL record the attempt: { timestamp, operation_type: "sync_attempt", status: "failed"|"succeeded", error_message }

---

### Requirement 50: Safe Synchronization After Post-Submission Edits

**User Story:** As a system, I want to synchronize post-submission edits safely, ensuring that version conflicts are properly detected and resolved.

#### Acceptance Criteria

1. WHEN a report has been synced (server acknowledged) and then edited locally, THE System SHALL increment local_version_number and create a new operation
2. WHEN syncing the new operation, THE SyncClient SHALL send: last_known_server_version_number (from previous sync) and new local_version_number
3. WHEN the server receives the operation, IF the server version matches last_known_server_version_number, THE Server SHALL accept the update and increment server_version_number
4. WHEN the update is accepted, THE Server SHALL return 200 with updated server_version_number and the report
5. WHEN the client receives the response, THE SyncClient SHALL update metadata: server_version_number = new value, last_synced_at = now, and mark report as "in_sync"

---

### Requirement 51: Synchronization Dashboard Display - Pending Reports

**User Story:** As a user, I want to see all my pending reports that have not yet been synced, so that I know which changes are waiting to be submitted.

#### Acceptance Criteria

1. WHEN the application displays the Sync Dashboard, THE Dashboard SHALL show a "Pending Reports" section
2. WHEN a report has pending operations queued but not yet sent, THE Dashboard SHALL display it in the Pending section with: report title, number of pending changes, last edit time, and operation count
3. WHEN clicking on a pending report in the dashboard, THE Dashboard SHALL show details: list of pending operations (create/update/delete), timestamps, and current local values
4. WHEN a pending report is updated with new changes, THE Dashboard SHALL update the display in real-time
5. WHEN there are no pending reports, THE Dashboard SHALL display "No pending changes"

---

### Requirement 52: Synchronization Dashboard Display - Syncing Reports

**User Story:** As a user, I want to see which reports are currently being synchronized, so that I understand what is in progress.

#### Acceptance Criteria

1. WHEN synchronization is in progress, THE Dashboard SHALL display a "Syncing Reports" section
2. WHEN an operation is being sent to the server, THE Dashboard SHALL display the report title with a "syncing" icon and progress indicator
3. WHEN multiple operations are syncing, THE Dashboard SHALL show: "Syncing 3 of 10 operations..." with a progress bar
4. WHEN an operation completes successfully during sync, THE Dashboard SHALL animate the report from "Syncing" to "Synchronized" section
5. WHEN synchronization is interrupted, THE Dashboard SHALL update the display to show "Sync interrupted - will resume when online" if offline, or "Paused - resume sync?" if online

---

### Requirement 53: Synchronization Dashboard Display - Synchronized Reports

**User Story:** As a user, I want to see which reports have been successfully synchronized, so that I can confirm my changes were submitted.

#### Acceptance Criteria

1. WHEN a report's operations are all acknowledged by the server, THE Dashboard SHALL display it in the "Synchronized Reports" section
2. WHEN displaying synchronized reports, THE Dashboard SHALL show: report title, sync completion time (e.g., "Synced 2 minutes ago"), and a checkmark icon
3. WHEN a synchronized report is subsequently edited, THE Dashboard SHALL move it back to "Pending Reports" section
4. WHEN there are no synchronized reports, THE Dashboard SHALL display "All changes are synced"
5. WHEN clicking a synchronized report, THE Dashboard SHALL display: last sync time, sync duration, and option to view sync history

---

### Requirement 54: Synchronization Dashboard Display - Failed Reports

**User Story:** As a user, I want to see reports that failed to synchronize, so that I can understand what went wrong and take action.

#### Acceptance Criteria

1. WHEN an operation fails to synchronize after all retries are exhausted, THE Dashboard SHALL display the report in a "Failed Reports" section
2. WHEN displaying failed reports, THE Dashboard SHALL show: report title, error message, number of failed attempts, and last attempt time
3. WHEN clicking on a failed report, THE Dashboard SHALL display details: full error message, operation that failed, and options to "Retry", "View Details", or "Edit & Resync"
4. WHEN the user clicks "Retry", THE Dashboard SHALL reset the operation status to "queued" and attempt synchronization again
5. WHEN there are failed reports, THE Dashboard SHALL display a warning badge with count on the sync dashboard tab/icon

---

### Requirement 55: Synchronization Dashboard Display - Conflicted Reports

**User Story:** As a user, I want to see reports that have conflicts between local and server versions, so that I can resolve them promptly.

#### Acceptance Criteria

1. WHEN a conflict is detected during synchronization, THE Dashboard SHALL display the report in a "Conflicted Reports" section
2. WHEN displaying conflicted reports, THE Dashboard SHALL show: report title, "Conflict Detected" label, affected fields, and resolution status
3. WHEN clicking on a conflicted report, THE Dashboard SHALL display the conflict resolution interface with side-by-side comparison
4. WHEN a conflict is resolved, THE Dashboard SHALL move the report to "Pending Reports" (if resolution requires new sync) or "Synchronized" (if resolution was accepted without change)
5. WHEN there are conflicted reports, THE Dashboard SHALL display a warning badge with count and highlight the section in yellow/orange

---

### Requirement 56: Synchronization Dashboard - Sync Status Summary

**User Story:** As a user, I want to see a summary of synchronization status, so that I can quickly understand the overall health of my pending changes.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE SyncSummary SHALL display: total pending operations, currently syncing count, failed count, conflicted count, last sync time
2. WHEN displaying sync summary, THE SyncSummary SHALL show: "12 pending, 2 syncing, 1 failed, 1 conflicted - Last sync: 5 minutes ago"
3. WHEN any status changes, THE SyncSummary SHALL update in real-time
4. WHEN the user is offline, THE SyncSummary SHALL display "Offline" with a timer showing how long the app has been offline
5. WHEN no pending operations exist, THE SyncSummary SHALL display "All synced - Your changes are up to date"

---

### Requirement 57: Synchronization Dashboard - Retry Controls

**User Story:** As a user, I want manual controls to retry failed synchronization operations, so that I can resolve issues without waiting for automatic retry.

#### Acceptance Criteria

1. WHEN a report has failed operations, THE Dashboard SHALL display a "Retry" button next to the failed report
2. WHEN the user clicks "Retry", THE Dashboard SHALL immediately retry the failed operation with a fresh attempt
3. WHEN retrying a failed operation, THE Dashboard SHALL display a loading indicator and update the status to "retrying"
4. WHEN a retry succeeds, THE Dashboard SHALL move the report to "Synchronized" section
5. WHEN a retry fails again, THE Dashboard SHALL display the new error message and allow another retry

---

### Requirement 58: Synchronization Dashboard - Retry All Failed Operations

**User Story:** As a user, I want to retry all failed operations at once, so that I can quickly resolve multiple sync issues.

#### Acceptance Criteria

1. WHEN there are multiple failed operations, THE Dashboard SHALL display a "Retry All Failed" button at the top of the Failed Reports section
2. WHEN the user clicks "Retry All Failed", THE Dashboard SHALL queue all failed operations for immediate retry
3. WHEN retrying all, THE Dashboard SHALL show a progress indicator: "Retrying 3 operations..."
4. WHEN retrying all completes, THE Dashboard SHALL display a summary: "2 succeeded, 1 still failing"
5. WHEN all operations succeed, THE Dashboard SHALL automatically move all reports to "Synchronized" section

---

### Requirement 59: Synchronization Dashboard - Pause/Resume Sync

**User Story:** As a user, I want to pause and resume synchronization, so that I can control when changes are sent to the server.

#### Acceptance Criteria

1. WHEN synchronization is in progress, THE Dashboard SHALL display a "Pause Sync" button
2. WHEN the user clicks "Pause Sync", THE SyncOrchestrator SHALL halt the current operation and release the sync lock without removing operations from queue
3. WHEN sync is paused, THE UI SHALL display "Sync paused" status and display a "Resume Sync" button
4. WHEN the user clicks "Resume Sync", THE SyncOrchestrator SHALL reinitiate synchronization with remaining queued operations
5. WHEN the app comes back online after being offline, THE System SHALL check for paused sync and prompt: "Sync is paused. Resume now?" before resuming

---

### Requirement 60: Idempotent Repeated Synchronization

**User Story:** As a system, I want repeated synchronization of the same operations to be idempotent, so that syncing twice produces the same result as syncing once.

#### Acceptance Criteria

1. WHEN synchronization is performed and all operations complete successfully, THE System SHALL mark all operations as "acknowledged"
2. WHEN the user manually triggers "Sync Now" immediately after, THE System SHALL recognize that all operations are already "acknowledged" and skip sending them again
3. WHEN querying pending operations after a successful sync, THE OperationQueue SHALL return an empty queue
4. WHEN the user triggers synchronization again, THE System SHALL check for pending operations; if none exist, THE System SHALL return success with "0 operations synced"
5. WHEN repeated syncs occur with the same operations still queued, THE System SHALL send them again with the same `Idempotency-Key` and server shall return the same result

---

### Requirement 61: Handle Duplicate Request Retries

**User Story:** As a system, I want duplicate requests (same operation retried due to network failure) to be handled without creating duplicate reports.

#### Acceptance Criteria

1. WHEN an operation fails with a network timeout, THE SyncClient SHALL retry with the same `Idempotency-Key` and operation data
2. WHEN the server receives the retry request with the same `Idempotency-Key`, THE Server SHALL recognize it as a retry attempt
3. IF the original request was processed successfully, THE Server SHALL return the previous success response without re-processing
4. WHEN no duplicate is created, THE Client SHALL receive confirmation that the operation succeeded (even though it was already processed)
5. WHEN querying the reports table, THE System SHALL verify no duplicate reports were created despite multiple retries

---

### Requirement 62: Interruption During Multi-Operation Sync

**User Story:** As a system, I want to handle network interruptions that occur mid-sync when multiple operations are being sent, so that partial progress is preserved.

#### Acceptance Criteria

1. WHEN synchronizing 10 operations and the network disconnects after 7 operations are acknowledged, THE SyncClient SHALL detect the disconnection
2. WHEN disconnection is detected, THE SyncClient SHALL mark operations 1-7 as "acknowledged" and operations 8-10 as "pending_retry"
3. WHEN the connection is restored, THE SyncOrchestrator SHALL resume sync with operations 8-10, skipping operations 1-7
4. WHEN resuming sync, THE System SHALL NOT resend operations 1-7 even with the same `Idempotency-Key`
5. WHEN sync completes after resume, THE System SHALL update metadata and mark all 10 operations as acknowledged

---

### Requirement 63: Concurrent Modifications Conflict Scenario

**User Story:** As a system, I want to detect and handle conflicts when both local and server modify the same report concurrently, so that data consistency is maintained.

#### Acceptance Criteria

1. WHEN a report is synced at version 5, local_version_number = 5, server_version_number = 5
2. WHEN the user edits locally (offline), local_version_number becomes 6
3. WHEN another user edits on the server (server_version_number becomes 6), THE Server state = {version: 6, different_field_values}
4. WHEN the offline user comes online and syncs local_version_number=6 with last_known_server_version_number=5, THE Server SHALL detect mismatch and return 409
5. WHEN 409 is returned, THE System SHALL fetch server version (v6) and display conflict resolution interface

---

### Requirement 64: Conflict Resolution Workflow - User Accept Local

**User Story:** As a user, I want to resolve conflicts by choosing to keep my local version, so that my edits take precedence over server changes.

#### Acceptance Criteria

1. WHEN a conflict is displayed with "Use Local" option selected, THE UI SHALL show local values highlighted in green
2. WHEN the user clicks "Save Resolution - Use Local", THE System SHALL queue a new update operation with local_version_number and all local values
3. WHEN syncing the resolved operation, THE System SHALL send it as a fresh update attempt (treating it as a new edit)
4. WHEN the server processes the resolution operation, IF the server version has not changed since conflict, THE Server SHALL accept and increment version
5. WHEN the resolution is accepted, THE System SHALL mark conflict as "resolved_local" in activity history

---

### Requirement 65: Conflict Resolution Workflow - User Accept Server

**User Story:** As a user, I want to resolve conflicts by accepting the server version, so that I can synchronize with updates made by others.

#### Acceptance Criteria

1. WHEN a conflict is displayed with "Use Server" option selected, THE UI SHALL show server values highlighted in blue
2. WHEN the user clicks "Save Resolution - Use Server", THE System SHALL fetch the latest server version and replace local report with it
3. WHEN accepting server version, THE System SHALL remove the conflicted operation from the queue (do not retry sending local changes)
4. WHEN accepting server version, THE System SHALL update local_version_number = server_version_number and mark report as "in_sync"
5. WHEN the resolution is complete, THE System SHALL mark conflict as "resolved_server" in activity history

---

### Requirement 66: Multiple Pending Operations Synchronization

**User Story:** As a system, I want to synchronize multiple pending operations from multiple reports, so that users can batch sync all offline work at once.

#### Acceptance Criteria

1. WHEN a user has 20 pending operations across 5 different reports, THE OperationQueue SHALL return them in FIFO order by creation time
2. WHEN synchronizing, THE SyncClient SHALL send operations in batches of up to 10 to avoid timeouts (or as configured)
3. WHEN a batch completes, THE SyncClient SHALL immediately send the next batch without waiting for user action
4. WHEN operations are from different reports, THE System SHALL not enforce any order between reports, only within each report's operation sequence
5. WHEN all operations complete, THE Dashboard SHALL display: "Synced 20 operations across 5 reports in 15 seconds"

---

### Requirement 67: Handle Server Acknowledgment Failures

**User Story:** As a system, I want to handle cases where the server processes an operation but the acknowledgment response fails to reach the client, so that operations are not lost or duplicated.

#### Acceptance Criteria

1. WHEN an operation is processed by the server but the response times out (>30 seconds with no response), THE SyncClient SHALL treat this as uncertain
2. WHEN an acknowledgment is uncertain, THE SyncClient SHALL query the server for the operation status using the operationId
3. WHEN querying status, IF the server confirms the operation was processed, THE SyncClient SHALL mark it as "acknowledged" without resending
4. WHEN querying status, IF the server confirms the operation was NOT processed, THE SyncClient SHALL mark it as "pending_retry" and retry
5. WHEN querying status, IF the server cannot determine status (timeout/error), THE SyncClient SHALL mark as "pending_retry" and retry after backoff

---

### Requirement 68: Synchronization Test Scenario - Single Operation Idempotency

**User Story:** As a developer, I want to test that syncing the same operation twice produces the same result, so that idempotency is verified.

#### Acceptance Criteria

1. WHEN a report is created offline with specific data and synced successfully, THE System SHALL record the server response (serverId, version, timestamp)
2. WHEN manually triggering sync again immediately, THE System SHALL recognize all operations are acknowledged and return "0 operations synced"
3. WHEN querying the server for the report, THE System SHALL find exactly one report with the original clientId and serverId
4. WHEN repeating this scenario 5 times, THE System SHALL consistently produce same result: 1 report created, 0 duplicates, all syncs return "already synced"

---

### Requirement 69: Synchronization Test Scenario - Network Failure During Batch Sync

**User Story:** As a developer, I want to test that network failures during batch synchronization are handled gracefully, so that operations are properly queued for retry.

#### Acceptance Criteria

1. WHEN 10 operations are queued and sync begins, THE DebugPanel SHALL allow simulating a network disconnection after 5 operations are sent
2. WHEN network is simulated as disconnected mid-sync, THE SyncClient SHALL detect timeout and halt
3. WHEN sync resumes after reconnection, THE System SHALL resume with operations 6-10, skipping operations 1-5
4. WHEN sync completes, THE Dashboard SHALL show all 10 operations as "acknowledged" with no duplicates created
5. WHEN inspecting the operation queue post-sync, THE System SHALL confirm it contains 0 pending operations

---

### Requirement 70: Synchronization Test Scenario - Concurrent Edit Conflict

**User Story:** As a developer, I want to test conflict detection when the same report is edited locally and on the server, so that conflicts are properly identified and displayed.

#### Acceptance Criteria

1. WHEN a report (id=100) is synced at version 5, THE local metadata stores: local_version_number=5, server_version_number=5
2. WHEN the user edits the report offline and version increments to local_version_number=6, THE system queues an update operation
3. WHEN another user simultaneously edits the same report on the server (server_version_number becomes 6 with different field values), THE Server stores the new version
4. WHEN the offline user comes online and syncs with last_known_server_version_number=5 and local_version_number=6, THE Server returns 409 Conflict
5. WHEN 409 is received, THE ConflictResolver SHALL fetch server version (v6), display side-by-side comparison, and allow user resolution

