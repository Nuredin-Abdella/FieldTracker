# Technical Design Document

## Stage 5: Offline-First Functionality

**Version:** 1.0  
**Status:** Draft - Design Phase  
**Last Updated:** 2024

---

## Overview

This design document specifies the technical architecture for Stage 5: Offline-First Functionality of the FieldTracks field issue tracker. The system will enable seamless offline operation through a comprehensive persistence layer built on IndexedDB (via Dexie.js), service worker-based caching, and local operation queuing.

### Key Design Principles

1. **Data Durability**: All user data persists across browser sessions and survives offline periods
2. **Progressive Enhancement**: Offline features extend existing functionality without breaking online experience
3. **Separation of Concerns**: Clear isolation between UI, persistence layer, sync preparation, and service worker
4. **Foundation for Sync**: Operation queue and metadata structures are designed to feed Stage 6 sync engine
5. **User Transparency**: Online/offline status is always visible; sync readiness is clear
6. **Local-First**: Data is queued locally first; sync is secondary concern for now

### Technology Stack

- **Dexie.js v3.2.4**: IndexedDB abstraction (already in package.json)
- **Service Worker API**: Browser API for background sync and caching
- **Storage API**: Browser Storage API for quota management
- **Network Status API**: Browser API for online/offline detection
- **IndexedDB**: Client-side NoSQL database

---

## Architecture

The offline-first architecture is built on five core layers:

### Architecture Layers

```
┌─────────────────────────────────────────────────────┐
│          UI Layer (React Components)                │
│  - StatusIndicator, OfflineWarningBanner, etc.     │
└──────────────┬──────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────┐
│          State Management Layer                      │
│  - OfflineContext (Redux-like state management)     │
│  - NetworkStatusMonitor (online/offline state)      │
└──────────────┬──────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────┐
│          Service Layer                              │
│  - PersistenceLayer (CRUD operations)              │
│  - OperationQueue (pending operations)             │
│  - DraftManager (draft handling)                   │
│  - StorageManager (quota management)               │
└──────────────┬──────────────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────┐
│          Offline Storage Layer                      │
│  - IndexedDB (via Dexie.js)                        │
│  - Service Worker (caching & fetch interception)   │
│  - Web Manifest (PWA metadata)                     │
└─────────────────────────────────────────────────────┘
```

### Data Flow

```
User Interaction
  │
  ├─ Check online status (NetworkStatusMonitor)
  │
  ├─ Validate input
  │
  ├─ Call service method (PersistenceLayer)
  │
  ├─ Persist to IndexedDB
  │  ├─ Update report/draft
  │  ├─ Queue operation
  │  └─ Update metadata
  │
  ├─ Emit event (OfflineContext listeners)
  │
  ├─ Update UI state
  │
  └─ User sees consistent, updated UI
```

### Technology Stack Integration

```
Dexie.js (IndexedDB abstraction)
  ├─ Defines schema and stores
  ├─ Provides transaction support
  └─ Handles index management

Service Worker
  ├─ Intercepts fetch requests
  ├─ Implements caching strategies
  └─ Serves offline fallback

Network Status API
  ├─ Detects online/offline
  └─ Triggers state updates

React Context
  ├─ Distributes offline state
  └─ Provides methods to components
```

---

## Components and Interfaces

### Service Components

#### 1. OfflineDatabase (Singleton)

```javascript
class OfflineDatabase {
  // Constructor initializes Dexie instance
  constructor()
  
  // Lifecycle
  async initialize(): Promise<void>
  async isAvailable(): Promise<boolean>
  
  // Exposed: db.reports, db.drafts, db.operations, db.metadata
}
```

#### 2. PersistenceLayer

```javascript
class PersistenceLayer {
  reports: ReportsPersistence
  drafts: DraftsPersistence
  operations: OperationsPersistence
  metadata: MetadataPersistence
  
  async executeTransaction(callback): Promise<any>
}
```

#### 3. OperationQueue

```javascript
class OperationQueue {
  async enqueue(operation): Promise<string>
  async dequeue(operationId): Promise<void>
  async peek(count): Promise<Operation[]>
  async getOperationsByReportId(reportId): Promise<Operation[]>
  async clear(): Promise<void>
  getCount(): number
}
```

#### 4. NetworkStatusMonitor

```javascript
class NetworkStatusMonitor {
  initialize(): void
  addEventListener(callback): () => void
  getStatus(): { isOnline: boolean, since: timestamp }
  private emitStatusChange(isOnline): void
}
```

#### 5. StorageManager

```javascript
class StorageManager {
  async getStorageStatus(): Promise<StorageStatus>
  async estimateStorageNeeded(data): Promise<{ estimatedSize, willExceed }>
  async cleanupOldData(): Promise<void>
  async requestPersistentStorage(): Promise<boolean>
}
```

#### 6. DraftManager

```javascript
class DraftManager {
  async createDraft(draft): Promise<string>
  async saveDraft(draft): Promise<void>
  async getDrafts(userId): Promise<Draft[]>
  async deleteDraft(draftId): Promise<void>
  startAutoSave(draftId, interval)
  stopAutoSave(draftId)
}
```

### UI Components

#### 1. StatusIndicator
Props: `{ isOnline, pendingOperationCount, isDebugMode }`
Renders: Online/Offline status with operation count

#### 2. PendingOperationsCounter
Props: `{ count, onClick }`
Renders: Badge showing number of pending operations

#### 3. OfflineWarningBanner
Props: `{ isOffline, pendingOperationCount }`
Renders: Full-width warning banner when offline

#### 4. DraftAutoSaveIndicator
Props: `{ lastSaveTime, isSaving, error }`
Renders: Auto-save status and timestamps

#### 5. DebugPanel (Development Only)
Props: `{ onToggleOffline, onClearQueue }`
Renders: Testing controls for offline simulation

### Context API

```javascript
// OfflineContext
{
  persistenceLayer: PersistenceLayer,
  networkMonitor: NetworkStatusMonitor,
  
  // State
  isOnline: boolean,
  pendingOperationCount: number,
  lastSyncTime: timestamp,
  
  // Methods
  createReport(reportData): Promise<string>,
  updateReport(reportId, changes): Promise<void>,
  deleteReport(reportId): Promise<void>,
  saveDraft(draftData): Promise<string>,
  getOperations(): Promise<Operation[]>,
  
  // Events
  on(eventName, callback): void,
  off(eventName, callback): void
}
```

---

## Data Models

### Report Model

```javascript
interface Report {
  id: UUID                              // Client-generated
  title: string (10-200 chars)
  description: string (20-2000 chars)
  priority: "low" | "medium" | "high"
  status: "open" | "in_progress" | "closed"
  location: string
  coordinates: {
    latitude: number,
    longitude: number
  }
  creator: {
    id: UUID,
    name: string,
    role: "fieldworker" | "coordinator"
  }
  assignee: {
    id: UUID | null,
    name: string | null
  }
  createdAt: ISO8601
  updatedAt: ISO8601
  deletedAt: ISO8601 | null
  isDeleted: boolean                    // Soft delete flag
  attachments: Array<Attachment>
  tags: Array<string>
  customFields: object
  
  // Offline fields
  localVersionNumber: number            // Starts at 1
  serverVersionNumber: number           // Starts at 0
  syncStatus: "pending_initial_sync" | "in_sync" | "pending_update" | "conflict"
}

interface Attachment {
  id: UUID,
  filename: string,
  mimeType: string,
  size: number,
  url: string
}
```

### Draft Model

```javascript
interface Draft {
  id: UUID                              // Auto-generated
  userId: UUID
  title: string | ""
  description: string | ""
  priority: string | "medium"
  status: string | "open"
  location: string | ""
  coordinates: {
    latitude: number | null,
    longitude: number | null
  }
  createdAt: ISO8601
  updatedAt: ISO8601
  lastAutoSaveAt: ISO8601
  attachmentBlobs: Array<AttachmentBlob>
  customFields: object
  validationErrors: Array<ValidationError>
  autosaveTimer: number | null
}

interface AttachmentBlob {
  tempId: UUID,
  blob: Blob,
  filename: string
}

interface ValidationError {
  field: string,
  message: string
}
```

### Operation Model

```javascript
interface Operation {
  id: UUID                              // Operation ID
  reportId: UUID                        // Report being operated on
  userId: UUID
  operationType: "create" | "update" | "delete"
  timestamp: ISO8601
  reportData: object                    // Full report or changed fields
  changes: object | null                // { fieldName: { oldValue, newValue } }
  
  // Conflict metadata
  localVersionNumber: number
  serverVersionNumber: number
  lastKnownServerVersionNumber: number
  timestamp_of_edit: ISO8601
  
  // Idempotency
  idempotencyKey: string               // UUID_operationType_timestamp
  status: "pending" | "syncing" | "completed" | "failed"
  retryCount: number
  lastRetryAt: ISO8601 | null
  
  // Queue management
  operationSequenceNumber: number      // For FIFO ordering
}
```

### Sync Metadata Model

```javascript
interface SyncMetadata {
  reportId: UUID                       // Primary key
  
  // Versioning
  localVersionNumber: number           // Current local version
  serverVersionNumber: number          // Last known server version
  
  // Sync state
  syncStatus: "pending_initial_sync" | "in_sync" | "pending_update" | "conflict"
  lastSyncedAt: ISO8601 | null
  
  // Conflict detection
  hasConflict: boolean
  conflictResolutionStrategy: "local_wins" | "server_wins" | "manual" | null
  
  // Queue status
  pendingOperationCount: number
  lastModifiedAt: ISO8601
  
  // Tracking
  createdAt: ISO8601
  updatedAt: ISO8601
}
```

---

## 1. IndexedDB Schema (Dexie.js)

### Database Structure

```
FieldTracks Database
├── reports (Object Store)
│   ├── Keys: id (UUID)
│   ├── Indexes: createdAt, userId, status, syncStatus
│   └── Contents: Complete report objects with all fields
├── drafts (Object Store)
│   ├── Keys: id (UUID)
│   ├── Indexes: createdAt, userId
│   └── Contents: Partial report objects being edited
├── operations (Object Store)
│   ├── Keys: id (UUID)
│   ├── Indexes: createdAt, reportId, operationType
│   └── Contents: Queued operations (create/update/delete)
└── metadata (Object Store)
    ├── Keys: reportId (UUID)
    ├── Indexes: syncStatus
    └── Contents: Sync tracking and versioning data
```

### Schema Definition (Dexie Format)

```javascript
// Pseudo-code representation
Database Schema: {
  name: "FieldTracks",
  version: 1,
  stores: {
    reports: "id, createdAt, userId, status, syncStatus",
    drafts: "id, createdAt, userId",
    operations: "id, createdAt, reportId, operationType",
    metadata: "reportId, syncStatus"
  }
}
```

### Object Store Details

#### Reports Store
- **Primary Key**: `id` (UUID v4, auto-generated on creation)
- **Indexes**:
  - `createdAt`: Timestamp for sorting recent first
  - `userId`: Filter by creator
  - `status`: Filter by report status (open/in-progress/closed)
  - `syncStatus`: Track sync state (pending_initial_sync, in_sync)

#### Drafts Store
- **Primary Key**: `id` (UUID v4, auto-generated)
- **Indexes**:
  - `createdAt`: Sort by creation time
  - `userId`: Filter by author
- **Purpose**: Store incomplete reports being edited

#### Operations Store
- **Primary Key**: `id` (UUID v4, auto-generated per operation)
- **Indexes**:
  - `createdAt`: FIFO ordering
  - `reportId`: Find all operations for a report
  - `operationType`: Filter by type (create, update, delete)
- **Purpose**: Queue of pending operations for Stage 6 sync

#### Metadata Store
- **Primary Key**: `reportId` (UUID, matches report ID)
- **Indexes**:
  - `syncStatus`: Find reports by sync state
- **Purpose**: Track version numbers, sync state, conflict flags

### Schema Initialization Process

1. **Database Creation**: Dexie automatically creates/upgrades schema on `db.open()`
2. **Version Management**: Schema version stays at 1 during Stage 5 (no breaking changes)
3. **Index Creation**: Indexes are created by Dexie based on store definition
4. **Error Handling**: IndexedDB unavailability is caught and reported

---

## 2. Data Models

### Report Model

```
Report {
  id: UUID v4                           // Client-generated UUID
  title: string (10-200 chars)          // Required, validated
  description: string (20-2000 chars)   // Required, validated
  priority: "low" | "medium" | "high"   // Enum, default "medium"
  status: "open" | "in_progress" | "closed"  // Enum, default "open"
  location: string                      // Address or location description
  coordinates: {                        // GPS coordinates
    latitude: number,
    longitude: number
  }
  creator: {                            // Report creator info
    id: UUID,
    name: string,
    role: "fieldworker" | "coordinator"
  }
  assignee: {                           // Optional assignment
    id: UUID | null,
    name: string | null
  }
  createdAt: ISO8601 timestamp          // Set on creation, never modified
  updatedAt: ISO8601 timestamp          // Updated on each modification
  deletedAt: ISO8601 timestamp | null   // Set on soft delete
  isDeleted: boolean                    // Soft delete flag
  attachments: Array<{                  // Attached files/images
    id: UUID,
    filename: string,
    mimeType: string,
    size: number,
    url: string
  }>
  tags: Array<string>                   // User-defined tags
  customFields: object                  // Extended fields (key-value)
  
  // Offline-specific fields
  localVersionNumber: number            // Incremented on local edits (1 on creation)
  serverVersionNumber: number           // Set from server (0 initially)
  syncStatus: "pending_initial_sync" | "in_sync" | "pending_update" | "conflict"
}
```

**Notes:**
- `localVersionNumber` starts at 1 when report is created offline
- `serverVersionNumber` is 0 until first sync with server
- `syncStatus` guides sync engine behavior in Stage 6
- `isDeleted` flag enables soft deletes without data loss

### Draft Model

```
Draft {
  id: UUID v4                           // Auto-generated
  userId: UUID                          // Owner of draft
  title: string | ""                    // Partial form field
  description: string | ""              // Partial form field
  priority: string | "medium"           // Partial form field
  status: string | "open"               // Partial form field
  location: string | ""                 // Partial form field
  coordinates: {                        // Partial GPS data
    latitude: number | null,
    longitude: number | null
  }
  createdAt: ISO8601 timestamp          // When draft was first created
  updatedAt: ISO8601 timestamp          // Last auto-save or manual save
  lastAutoSaveAt: ISO8601 timestamp     // Track auto-save timing
  
  // Metadata
  attachmentBlobs: Array<{              // Local blob references (for images)
    tempId: UUID,
    blob: Blob,
    filename: string
  }>
  customFields: object                  // Partial custom fields
  validationErrors: Array<{             // Track validation state
    field: string,
    message: string
  }>
  autosaveTimer: number | null          // Handle for auto-save timer
}
```

**Notes:**
- Drafts store partial data; validation is not enforced
- `lastAutoSaveAt` helps show user when changes were saved
- Blobs are stored locally for preview; uploaded on submission
- Validation errors are tracked but don't block saving

### Operation Model

```
Operation {
  id: UUID v4                           // Unique operation ID
  reportId: UUID                        // Report being operated on
  userId: UUID                          // User who initiated operation
  operationType: "create" | "update" | "delete"
  
  // Operation data
  timestamp: ISO8601 timestamp          // When operation was created
  reportData: object                    // Full report or changed fields only
  
  // For updates: track what changed
  changes: {
    [fieldName]: {
      oldValue: any,
      newValue: any
    }
  } | null                              // null for create/delete
  
  // Conflict and sync metadata
  localVersionNumber: number            // Local version at time of operation
  serverVersionNumber: number           // Server version known at operation time
  lastKnownServerVersionNumber: number  // For conflict detection
  timestamp_of_edit: ISO8601 timestamp  // When edit occurred locally
  
  // Idempotency and retry information
  idempotencyKey: string                // UUID-based key for idempotency
  status: "pending" | "syncing" | "completed" | "failed"
  retryCount: number                    // Number of sync attempts (Stage 6)
  lastRetryAt: ISO8601 timestamp | null // Last retry timestamp (Stage 6)
  
  // For debugging
  operationSequenceNumber: number       // Incremental counter for FIFO ordering
}
```

**Notes:**
- `idempotencyKey` = `reportId + "_" + operationType + "_" + timestamp`
- Operations are stored in FIFO order by `createdAt` and `operationSequenceNumber`
- Status field starts as "pending"; modified by Stage 6 sync
- Changes object only populated for updates; null for create/delete

### Sync Metadata Model

```
SyncMetadata {
  reportId: UUID                        // Primary key
  
  // Version tracking
  localVersionNumber: number            // Current local version (starts at 1)
  serverVersionNumber: number           // Last known server version (starts at 0)
  
  // Sync state
  syncStatus: "pending_initial_sync" | "in_sync" | "pending_update" | "conflict"
  lastSyncedAt: ISO8601 timestamp | null // Last successful sync
  
  // Conflict detection
  hasConflict: boolean                  // true if server and local diverged
  conflictResolutionStrategy: "local_wins" | "server_wins" | "manual" | null
  
  // For Stage 6
  pendingOperationCount: number         // How many operations waiting to sync
  lastModifiedAt: ISO8601 timestamp     // Last local modification
  
  // Tracking
  createdAt: ISO8601 timestamp          // When metadata was created
  updatedAt: ISO8601 timestamp          // Last metadata update
}
```

**Sync Status Transitions (Stage 5 → Stage 6):**

```
Stage 5 (Offline):
  pending_initial_sync  → Report created offline, never synced
  in_sync               → Report synced with server, no pending changes
  pending_update        → Report has pending local changes waiting to sync
  conflict              → (Marked by Stage 6) conflicting local/server versions

Stage 6 (Sync Phase):
  Transitions are handled by sync engine
```

---

## 3. Service Worker & PWA

### Service Worker Architecture

```
Service Worker Lifecycle
├── Installation (service-worker.js)
│   ├── Cache static assets
│   ├── Create cache storage
│   └── Set initial state
├── Activation
│   ├── Clean old caches
│   ├── Set up fetch handlers
│   └── Enable offline mode
└── Runtime (Fetch Events)
    ├── HTML files: network-first
    ├── Versioned assets: cache-first
    └── Offline fallback
```

### Caching Strategies

#### Network-First (HTML Files)
```
Request Flow:
  1. Try network request
  2. If successful, cache response and return
  3. If network fails, return cached version
  4. If no cache, return offline fallback page

Rationale: HTML should be fresh; fallback preserves functionality
```

#### Cache-First (Versioned Assets)
```
Request Flow:
  1. Check cache for asset
  2. If found, return from cache (versioning prevents stale content)
  3. If not in cache, fetch from network and cache
  4. If network fails and not cached, return 404

Rationale: Versioned assets (bundle.abc123.js) won't change; cache is safe
```

### Asset Manifest & Versioning

```javascript
// manifest.json (created by build process)
{
  "version": "1.0.0",
  "assets": [
    {
      "path": "/index.html",
      "hash": "sha256:abc123..."
    },
    {
      "path": "/bundle.a1b2c3d4e5.js",
      "hash": "sha256:def456..."
    },
    {
      "path": "/style.x1y2z3.css",
      "hash": "sha256:ghi789..."
    }
  ],
  "cacheName": "fieldtracks-v1-a1b2c3d4"
}
```

**Versioning Strategy:**
- Build process includes content hash in asset filenames (Vite standard)
- Service worker cache is named with version: `fieldtracks-v{major}-{hash}`
- On new build, old cache is automatically cleaned during service worker activation
- No manual cache busting needed; versioning is automatic

### Offline Fallback Page

```html
<!-- Served when navigating to uncached page while offline -->
<!DOCTYPE html>
<html>
<head>
  <title>FieldTracks - Offline</title>
  <style>
    /* Minimal styles, no external dependencies */
    body { font-family: system-ui; padding: 2rem; }
    .container { max-width: 600px; margin: 0 auto; }
    .alert { background: #fef3cd; padding: 1rem; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>You're Offline</h1>
    <p>You're browsing without an internet connection.</p>
    <p>Available pages:</p>
    <ul>
      <li><a href="/">Dashboard</a></li>
      <li><a href="/reports/my">My Reports</a></li>
      <li><a href="/reports/create">Create Report</a></li>
    </ul>
    <p>Once online, you'll be able to access all pages.</p>
  </div>
</body>
</html>
```

### Service Worker Installation Lifecycle

```javascript
// Pseudo-code
self.addEventListener('install', event => {
  // 1. Cache all static assets
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(REQUIRED_ASSETS))
  )
  // 2. Skip waiting to activate immediately
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  // 1. Clean old caches
  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(
        names.map(name => 
          !ACTIVE_CACHES.includes(name) && caches.delete(name)
        )
      )
    )
  )
  // 2. Take control of all pages
  self.clients.claim()
})

self.addEventListener('fetch', event => {
  // Route to appropriate strategy
  if (isHtmlFile(event.request)) {
    event.respondWith(networkFirst(event.request))
  } else if (isVersionedAsset(event.request)) {
    event.respondWith(cacheFirst(event.request))
  }
})
```

---

## 4. Web Manifest

### manifest.json Structure

```json
{
  "name": "FieldTracks - Offline Field Issue Tracker",
  "short_name": "FieldTracks",
  "description": "Track and manage field issues with offline support",
  "start_url": "/",
  "display": "standalone",
  "orientation": "portrait-primary",
  "scope": "/",
  "theme_color": "#1f2937",
  "background_color": "#ffffff",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/icons/icon-maskable-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "maskable"
    },
    {
      "src": "/icons/icon-maskable-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ],
  "categories": ["productivity"],
  "screenshots": [
    {
      "src": "/screenshots/mobile.png",
      "sizes": "540x720",
      "type": "image/png",
      "form_factor": "narrow"
    }
  ]
}
```

**Key Properties:**
- `display: "standalone"`: App appears without browser UI (native-like)
- `theme_color`: Colors browser chrome and address bar
- `background_color`: Splash screen background during launch
- `start_url`: Page to load when user opens app
- Icons with `purpose: "maskable"` support adaptive icon shaping on some platforms

### HTML Head Link

```html
<link rel="manifest" href="/manifest.json">
<link rel="apple-touch-icon" href="/icons/icon-192x192.png">
<meta name="theme-color" content="#1f2937">
```

---

## 5. Persistence Layer API

### Module: `PersistenceLayer`

The persistence layer provides a consistent, promise-based API for all offline data operations.

#### Database Initialization

```javascript
class OfflineDatabase {
  constructor() {
    this.db = new Dexie('FieldTracks')
    this.db.version(1).stores({
      reports: 'id, createdAt, userId, status, syncStatus',
      drafts: 'id, createdAt, userId',
      operations: 'id, createdAt, reportId, operationType',
      metadata: 'reportId, syncStatus'
    })
  }

  async initialize() {
    // Returns Promise<void>
    // Opens database; creates stores if needed
    // Throws error if initialization fails
  }

  async isAvailable() {
    // Returns Promise<boolean>
    // Check if IndexedDB is accessible
  }
}
```

#### Reports API

```javascript
class ReportsPersistence {
  async createReport(report) {
    // Input: Report object (with client-generated UUID)
    // Output: Promise<string> - returns report ID
    // Side effects: Stores report, initializes metadata
  }

  async readReport(reportId) {
    // Input: UUID of report
    // Output: Promise<Report | undefined>
  }

  async updateReport(report) {
    // Input: Report object with updates
    // Output: Promise<void>
    // Side effects: Updates report, increments localVersionNumber in metadata
  }

  async deleteReport(reportId) {
    // Input: UUID of report
    // Output: Promise<void>
    // Side effects: Sets isDeleted=true, deletedAt=now (soft delete)
  }

  async getAllReports(options = {}) {
    // Input: { excludeDeleted: true, limit: 100, offset: 0 }
    // Output: Promise<Report[]>
    // Returns reports sorted by createdAt descending
  }

  async getReportsByUserId(userId, options = {}) {
    // Input: UUID of user, options object
    // Output: Promise<Report[]>
    // Uses userId index for efficiency
  }

  async getReportsByStatus(status, options = {}) {
    // Input: Status enum value, options
    // Output: Promise<Report[]>
    // Uses status index
  }

  async getReportsByNotSynced() {
    // Returns reports with syncStatus !== 'in_sync'
    // For Stage 6 sync engine
  }
}
```

#### Drafts API

```javascript
class DraftsPersistence {
  async createDraft(draft) {
    // Input: Draft object (auto-generate UUID if not provided)
    // Output: Promise<string> - draft ID
  }

  async readDraft(draftId) {
    // Input: UUID of draft
    // Output: Promise<Draft | undefined>
  }

  async updateDraft(draft) {
    // Input: Draft object with updates
    // Output: Promise<void>
    // Side effects: Updates draft, sets updatedAt and lastAutoSaveAt
  }

  async deleteDraft(draftId) {
    // Input: UUID of draft
    // Output: Promise<void>
    // Side effects: Permanently removes draft from store
  }

  async getAllDrafts(userId, options = {}) {
    // Input: UUID of user, options
    // Output: Promise<Draft[]>
    // Returns drafts sorted by updatedAt descending
  }

  async getDraftsByUserId(userId) {
    // Convenience method
  }
}
```

#### Operations API

```javascript
class OperationsPersistence {
  async addOperation(operation) {
    // Input: Operation object
    // Output: Promise<string> - operation ID
    // Maintains FIFO queue in createdAt order
  }

  async getOperations(options = {}) {
    // Input: { reportId?: UUID, operationType?: string, limit?: number }
    // Output: Promise<Operation[]>
    // Returns operations in FIFO order (sorted by createdAt)
  }

  async removeOperation(operationId) {
    // Input: UUID of operation
    // Output: Promise<void>
    // Removes completed operation from queue
  }

  async clearOperations() {
    // Input: none
    // Output: Promise<void>
    // Clears all operations (rarely used, mainly for testing)
  }

  async getOperationCount() {
    // Output: Promise<number>
    // Returns count of pending operations
  }

  async getOperationsByReportId(reportId) {
    // Returns all operations for a specific report
  }
}
```

#### Metadata API

```javascript
class MetadataPersistence {
  async createMetadata(reportId, metadata) {
    // Input: reportId (UUID), metadata object
    // Output: Promise<void>
  }

  async readMetadata(reportId) {
    // Input: reportId
    // Output: Promise<SyncMetadata | undefined>
  }

  async updateMetadata(metadata) {
    // Input: SyncMetadata object with updates
    // Output: Promise<void>
  }

  async getAllMetadata(options = {}) {
    // Input: { syncStatus?: string }
    // Output: Promise<SyncMetadata[]>
  }

  async incrementLocalVersion(reportId) {
    // Increments localVersionNumber and updates updatedAt
    // Helper method for edit operations
  }

  async updateSyncStatus(reportId, status) {
    // Helper to update syncStatus
  }
}
```

### Error Handling

```javascript
class PersistenceError extends Error {
  constructor(message, code, originalError) {
    super(message)
    this.code = code  // 'QUOTA_EXCEEDED', 'NOT_AVAILABLE', 'NOT_FOUND', etc.
    this.originalError = originalError
  }
}

// In each persistence method:
try {
  // IndexedDB operation
} catch (error) {
  if (error.name === 'QuotaExceededError') {
    throw new PersistenceError(
      'Storage quota exceeded',
      'QUOTA_EXCEEDED',
      error
    )
  } else if (error.name === 'InvalidStateError') {
    throw new PersistenceError(
      'IndexedDB not available',
      'NOT_AVAILABLE',
      error
    )
  }
  // ... other error codes
}
```

### Transaction Handling

```javascript
class PersistenceLayer {
  async executeTransaction(callback) {
    // High-level transaction wrapper
    // Input: Callback function that performs operations
    // Output: Promise<any>
    // Guarantees ACID properties for multi-step operations
    
    // Example usage:
    // await persistenceLayer.executeTransaction(async (tx) => {
    //   await tx.reports.createReport(report)
    //   await tx.metadata.createMetadata(report.id, metadata)
    //   await tx.operations.addOperation(operation)
    // })
  }
}
```

---

## 6. Network Status Detection

### NetworkStatusMonitor Service

```javascript
class NetworkStatusMonitor {
  constructor() {
    this.isOnline = navigator.onLine
    this.listeners = new Set()
    this.debounceTimeout = null
    this.debounceDelay = 1000  // 1 second debounce
  }

  initialize() {
    // Set up event listeners for online/offline events
    // Listen to both window events and periodic checks
  }

  addEventListener(callback) {
    // Input: callback(isOnline: boolean)
    // Output: Subscription handle (for removal)
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }

  getStatus() {
    // Returns current status immediately
    // Output: { isOnline: boolean, since: timestamp }
  }

  private emitStatusChange(isOnline) {
    // Debounced status change emit
    // Prevents UI flickering with intermittent connections
  }
}

// Usage:
const monitor = new NetworkStatusMonitor()
monitor.addEventListener((isOnline) => {
  updateUIStatus(isOnline)
  if (isOnline) {
    triggerSync()  // Stage 6
  }
})
```

### Status State Machine

```
Offline State
├─ online event (or navigator.onLine = true)
│  └─ Debounce 1 second
│     └─ If still online: Transition to Online
│        └─ Emit statusChanged event
│        └─ Trigger pending sync (Stage 6)
└─ offline event (or navigator.onLine = false)
   └─ Transition to Offline
      └─ Emit statusChanged event

Online State
├─ offline event
│  └─ Transition to Offline
│     └─ Emit statusChanged event
│     └─ Pause any active sync
└─ No change until offline
```

---

## 7. UI Components

### StatusIndicator Component

```javascript
// Location: src/components/StatusIndicator.jsx

Component: StatusIndicator
Props: {
  isOnline: boolean,
  pendingOperationCount: number,
  isDebugMode: boolean
}

Renders:
  - Green indicator with "Online" text (if online)
  - Red indicator with "Offline - X pending" (if offline with pending ops)
  - Tooltip on click showing: status, time offline, pending operations detail
  - Animate transition when status changes (fade in 200ms)
  - Debug label "(Simulated)" appended if in simulated offline mode

Layout:
  ┌─────────────────────────────────┐
  │ ● Online  │ Pending: 3 changes │
  └─────────────────────────────────┘
      ↓ (click)
  ┌──────────────────────────────────┐
  │ Status: Online                   │
  │ Pending Operations: 3            │
  │ Last Change: Create report (5m) │
  │                                 │
  │ [Sync Now] [Dismiss]             │
  └──────────────────────────────────┘
```

### PendingOperationsCounter Component

```javascript
// Location: src/components/PendingOperationsCounter.jsx

Component: PendingOperationsCounter
Props: {
  count: number,
  onClick: () => void
}

Renders:
  - Hidden when count = 0
  - Badge with count (e.g., "3")
  - Updates immediately when operations added/removed
  - Shows loading spinner during sync (Stage 6)

Layout:
  ┌────────┐
  │ 📋     │
  │ [3]    │  ← Badge overlay
  └────────┘
```

### OfflineWarningBanner Component

```javascript
// Location: src/components/OfflineWarningBanner.jsx

Component: OfflineWarningBanner
Props: {
  isOffline: boolean,
  pendingOperationCount: number
}

Renders:
  - Full-width banner at top of page
  - Yellow/orange background with warning icon
  - Hidden when online
  - Shows: "You are offline. X changes waiting to sync."
  - Optional "Dismiss" button
  - Slide in animation when offline status detected

Layout:
  ┌────────────────────────────────────────┐
  │ ⚠️ You are offline. 3 changes pending │ [×]
  └────────────────────────────────────────┘
```

### DraftAutoSaveIndicator Component

```javascript
// Location: src/components/DraftAutoSaveIndicator.jsx

Component: DraftAutoSaveIndicator
Props: {
  lastSaveTime: Date | null,
  isSaving: boolean,
  error: Error | null
}

Renders:
  - Shows "Last saved: 2 minutes ago"
  - Shows spinner during save
  - Shows error message if save fails
  - Updates timestamp display (no need to refresh page)
  - Positioned subtly in form footer

Layout:
  Last saved: 2 minutes ago
  ⟳ Saving...
  ⚠️ Failed to save: storage quota exceeded
```

### StatusCheckBox (UI Pattern)

```javascript
// All pages include this pattern:
// Located in header/navigation bar

Header Layout:
┌──────────────────────────────────────────────────┐
│ FieldTracks          [StatusIndicator] [Profile] │
└──────────────────────────────────────────────────┘

StatusIndicator always visible
Always shows current status
Click to see details
```

---

## 8. Storage & Quota Management

### StorageManager Service

```javascript
class StorageManager {
  constructor() {
    this.quotaWarningThreshold = 0.80    // 80%
    this.quotaCriticalThreshold = 0.90   // 90%
  }

  async getStorageStatus() {
    // Output: {
    //   available: number (bytes),
    //   used: number (bytes),
    //   quota: number (bytes),
    //   percentUsed: number (0-100),
    //   status: 'ok' | 'warning' | 'critical'
    // }
    
    if (!navigator.storage?.estimate) {
      return null  // Not available in this browser
    }
    
    const estimate = await navigator.storage.estimate()
    return {
      available: estimate.quota - estimate.usage,
      used: estimate.usage,
      quota: estimate.quota,
      percentUsed: (estimate.usage / estimate.quota) * 100,
      status: this.getStatus(estimate.usage, estimate.quota)
    }
  }

  private getStatus(usage, quota) {
    const percent = usage / quota
    if (percent > this.quotaCriticalThreshold) return 'critical'
    if (percent > this.quotaWarningThreshold) return 'warning'
    return 'ok'
  }

  async estimateStorageNeeded(newData) {
    // Estimate size of new data before writing
    // Returns: { estimatedSize: number, willExceedQuota: boolean }
  }

  async cleanupOldData() {
    // Suggested cleanup strategy:
    // 1. Delete drafts older than 30 days
    // 2. Delete soft-deleted reports
    // 3. Archive completed reports
    // 4. Clean old operations
  }

  async requestPersistentStorage() {
    // Request persistent storage permission from browser
    // Returns: Promise<boolean>
    if (!navigator.storage?.persist) return false
    return navigator.storage.persist()
  }
}
```

### Quota Management Events

```javascript
class QuotaWatcher {
  async initialize(persistenceLayer, storageManager) {
    // Monitor quota in background
    setInterval(async () => {
      const status = await storageManager.getStorageStatus()
      
      if (status.status === 'warning') {
        emitEvent('storageWarning', status)
      } else if (status.status === 'critical') {
        emitEvent('storageCritical', status)
        // Prevent further writes until cleanup
      }
    }, 60000)  // Check every minute
  }
}

// In PersistenceLayer methods:
try {
  await db.reports.add(report)
} catch (error) {
  if (error.name === 'QuotaExceededError') {
    const status = await storageManager.getStorageStatus()
    emitEvent('quotaExceeded', {
      used: status.used,
      quota: status.quota,
      suggestedCleanup: ['Delete old drafts', 'Archive completed reports']
    })
    throw new PersistenceError('Quota exceeded', 'QUOTA_EXCEEDED', error)
  }
}
```

---

## 9. Application Initialization Sequence

### Boot Sequence Diagram

```
Application Start
│
├─ 1. Initialize IndexedDB
│  ├─ Create/open FieldTracks database
│  ├─ Create/verify object stores
│  └─ Verify indexes
│  └─ ✓ DB Ready
│
├─ 2. Register Service Worker
│  ├─ Check browser support
│  ├─ Register /service-worker.js
│  ├─ Wait for installation
│  └─ ✓ SW Active / ⚠ SW Not Supported
│
├─ 3. Detect Network Status
│  ├─ Query navigator.onLine
│  ├─ Set up event listeners
│  ├─ Initialize NetworkStatusMonitor
│  └─ ✓ Status: Online/Offline
│
├─ 4. Load Persisted Data
│  ├─ Query reports from IndexedDB
│  ├─ Load drafts
│  ├─ Count pending operations
│  ├─ Load sync metadata
│  └─ ✓ Data Loaded (X reports, Y drafts, Z pending)
│
├─ 5. Initialize UI Components
│  ├─ Set up StatusIndicator
│  ├─ Set up PendingOperationsCounter
│  ├─ Set up OfflineWarningBanner
│  ├─ Render main layout
│  └─ ✓ UI Ready
│
├─ 6. Display Notifications
│  ├─ Show "Welcome back" if data was restored
│  ├─ Show pending operations badge
│  ├─ Show storage warning if needed
│  └─ ✓ Ready for user interaction
│
└─ Application Ready
```

### Initialization Code Flow

```javascript
// src/main.jsx

async function initializeOfflineFeatures() {
  try {
    // Step 1: IndexedDB
    const offlineDb = new OfflineDatabase()
    await offlineDb.initialize()
    window.offlineDb = offlineDb
    console.log('✓ IndexedDB initialized')

    // Step 2: Service Worker
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register(
          '/service-worker.js'
        )
        console.log('✓ Service Worker registered', registration)
      } catch (error) {
        console.warn('⚠ Service Worker registration failed', error)
        // Continue without SW
      }
    } else {
      console.info('ℹ Service Workers not supported')
    }

    // Step 3: Network Status
    const networkMonitor = new NetworkStatusMonitor()
    networkMonitor.initialize()
    window.networkMonitor = networkMonitor
    console.log('✓ Network monitoring active')

    // Step 4: Load Data
    const persistenceLayer = new PersistenceLayer(offlineDb)
    const reports = await persistenceLayer.reports.getAllReports()
    const drafts = await persistenceLayer.drafts.getAllDrafts()
    const operationCount = await persistenceLayer.operations.getOperationCount()
    console.log(`✓ Data loaded: ${reports.length} reports, ${drafts.length} drafts, ${operationCount} pending`)

    // Step 5-6: UI initialization happens in React render
    return {
      persistenceLayer,
      networkMonitor,
      initialData: { reports, drafts, operationCount }
    }
  } catch (error) {
    console.error('✗ Initialization failed', error)
    // Display error UI; allow limited functionality
    return { error }
  }
}

// In React root render:
const offlineContext = await initializeOfflineFeatures()

ReactDOM.createRoot(document.getElementById('root')).render(
  <OfflineProvider value={offlineContext}>
    <App />
  </OfflineProvider>
)
```

### Error Recovery

```javascript
// If any step fails:
1. IndexedDB unavailable → Continue with in-memory only (read-only)
2. Service Worker failed → Continue without offline caching (online only)
3. Network detection failed → Assume online (safe default)
4. Data loading failed → Show error; retry on next page load
5. UI initialization failed → Show error screen with retry button
```

---

## 10. Operation Queue Architecture

### Operation Queue Specification

The operation queue is the foundation for Stage 6 synchronization.

#### Queue Structure

```
Operations are stored in FIFO order by:
  1. Primary sort: createdAt (timestamp)
  2. Secondary sort: operationSequenceNumber (incrementing counter)

This ensures operations are processed in exact order created.

Example Queue State:
┌──────────────────────────────────────────────────────┐
│ Operation Queue (3 pending operations)               │
├──────────────────────────────────────────────────────┤
│ 1. CREATE report-uuid-1 (2024-01-15 10:00:00)        │
│ 2. UPDATE report-uuid-1 (2024-01-15 10:05:00)        │
│ 3. CREATE report-uuid-2 (2024-01-15 10:10:00)        │
└──────────────────────────────────────────────────────┘
```

#### Operation Metadata for Conflict Detection

```javascript
Operation Metadata:
{
  operationId: "op-uuid",
  reportId: "report-uuid",
  operationType: "create|update|delete",
  
  // Conflict metadata
  localVersionNumber: 1,              // Local version at time of operation
  serverVersionNumber: 0,             // Server version known at operation time
  lastKnownServerVersionNumber: 0,    // For detecting server-side changes
  timestamp_of_edit: "2024-01-15T10:00:00Z",
  
  // Idempotency
  idempotencyKey: "report-uuid_create_1705320000",
  
  // Data
  reportData: { /* full report or changed fields */ },
  changes: null,  // For update: { fieldName: { oldValue, newValue } }
  
  // Status tracking
  status: "pending",
  createdAt: "2024-01-15T10:00:00Z"
}
```

#### Idempotency Key Strategy

```javascript
// Idempotency prevents duplicate syncs if requests retry

function generateIdempotencyKey(reportId, operationType, timestamp) {
  // Format: "reportId_operationType_unixTimestamp"
  const unix = Math.floor(new Date(timestamp).getTime() / 1000)
  return `${reportId}_${operationType}_${unix}`
}

// Example:
// CREATE operation: "9d6b0e21-b7c1-4e1f-b2d4-a1c9e8d7f6b5_create_1705320000"
// UPDATE operation: "9d6b0e21-b7c1-4e1f-b2d4-a1c9e8d7f6b5_update_1705320300"
// DELETE operation: "9d6b0e21-b7c1-4e1f-b2d4-a1c9e8d7f6b5_delete_1705320600"

// Idempotency ensures that if sync engine retries due to network failure,
// the server can recognize the duplicate and skip it
```

#### Operation Status Lifecycle (Stage 5 → Stage 6)

```
Stage 5 (Offline):
  "pending"  ← Initial state when operation created

Stage 6 (Sync):
  pending → syncing         (Sync engine starts processing)
  syncing → completed       (Successfully synced)
           ↘ failed         (Sync failed; will retry)
  failed  → pending_retry   (Scheduled for retry)
           → syncing        (Retrying)
```

#### Operation Types and Data Structure

```javascript
// CREATE Operation
{
  operationType: "create",
  reportData: {
    // Complete report object as created locally
    id: "uuid",
    title: "New Issue",
    description: "Details...",
    priority: "high",
    // ... all fields
  },
  changes: null  // Not applicable for creates
}

// UPDATE Operation
{
  operationType: "update",
  reportData: {
    // Complete updated report (for consistency)
    id: "uuid",
    // ... all fields with new values
  },
  changes: {
    // Track what actually changed
    "status": { oldValue: "open", newValue: "in_progress" },
    "priority": { oldValue: "low", newValue: "high" }
  }
}

// DELETE Operation
{
  operationType: "delete",
  reportData: {
    // Include id and potentially metadata for reference
    id: "uuid"
  },
  changes: null
}
```

#### Operation Queue Methods

```javascript
class OperationQueue {
  async enqueue(operation) {
    // Add operation to queue in FIFO order
    // Increments operationSequenceNumber
    // Persists to IndexedDB
    // Emits 'operationQueued' event
  }

  async dequeue(operationId) {
    // Remove operation from queue (after successful sync)
    // Emits 'operationDequeued' event
  }

  async peek(count = 10) {
    // Returns next N operations without removing
    // For Stage 6 sync engine
  }

  async getOperationsByReportId(reportId) {
    // Returns all operations for a specific report
    // Useful for conflict detection
  }

  async reorder(operation) {
    // Should not be called in Stage 5
    // For Stage 6: Move operation to front for priority
  }

  async clear() {
    // Clear all operations (testing only)
  }

  getCount() {
    // Return count of pending operations
    // Used by UI for counter display
  }
}
```

#### Queue State Persistence

```
All operations are persisted to IndexedDB immediately.
On application restart:
  1. Load all operations from "operations" store
  2. Sort by createdAt + operationSequenceNumber
  3. Restore queue state
  4. Continue from where left off

This ensures no operations are lost even if browser crashes.
```

---

## 11. Data Flow Diagrams

### Create Report Offline Flow

```
User Click: "Create Report"
│
├─ Load CreateReportPage
│  ├─ Check online status
│  ├─ If offline: Show warning banner
│  └─ Render form
│
├─ User fills form & clicks Submit
│
├─ Validation
│  ├─ Check title (10-200 chars)
│  ├─ Check description (20-2000 chars)
│  ├─ Validate priority & status enums
│  └─ Aggregate errors; show all at once
│
├─ If validation passes:
│  │
│  ├─ Generate UUID for report
│  │
│  ├─ Create Report Object:
│  │  ├─ id: UUID (client-generated)
│  │  ├─ title, description, priority, status
│  │  ├─ createdAt: now
│  │  ├─ updatedAt: now
│  │  ├─ localVersionNumber: 1
│  │  ├─ serverVersionNumber: 0
│  │  └─ syncStatus: "pending_initial_sync"
│  │
│  ├─ Persist to IndexedDB (transaction):
│  │  ├─ reports.add(report)
│  │  ├─ metadata.createMetadata(reportId, metadata)
│  │  └─ operations.add(CREATE operation)
│  │
│  ├─ Update UI:
│  │  ├─ Increment pending operations counter
│  │  ├─ Show success toast
│  │  └─ Navigate to report details page
│  │
│  └─ Emit event: 'reportCreated'
│     └─ (Listeners: Status indicator, Operation counter)
│
└─ Ready for Stage 6: Sync engine will pick up operation
```

### Edit Report Offline Flow

```
User Click: "Edit Report"
│
├─ Load ReportDetailsPage
│
├─ User clicks "Edit"
│  ├─ Load report from IndexedDB
│  ├─ Show edit form with current values
│  └─ Start draft auto-save (every 30 seconds)
│
├─ User modifies field (e.g., status: open → in_progress)
│
├─ Auto-save triggered (or manual save):
│  │
│  ├─ Validation on changed fields
│  │
│  ├─ Create UPDATE operation:
│  │  ├─ operationType: "update"
│  │  ├─ reportData: { complete updated report }
│  │  ├─ changes: { status: { open → in_progress } }
│  │  ├─ localVersionNumber: (current + 1)
│  │  └─ timestamp_of_edit: now
│  │
│  ├─ Update in transaction:
│  │  ├─ Update report in reports store
│  │  ├─ Increment localVersionNumber in metadata
│  │  ├─ Add operation to operations store
│  │  └─ Update draft (if editing from draft)
│  │
│  ├─ Update UI:
│  │  ├─ Show "Last saved: 1 minute ago"
│  │  ├─ Update pending counter
│  │  └─ Emit 'reportUpdated' event
│  │
│  └─ Continue editing or submit
│
└─ Ready for Stage 6: Operation queued with metadata
```

### Delete Report Offline Flow

```
User Click: "Delete Report"
│
├─ Show confirmation dialog
│
├─ User confirms
│  │
│  ├─ Create DELETE operation:
│  │  ├─ operationType: "delete"
│  │  ├─ reportData: { id }
│  │  ├─ localVersionNumber: (current + 1)
│  │  └─ timestamp_of_edit: now
│  │
│  ├─ Update in transaction:
│  │  ├─ Set report.isDeleted = true
│  │  ├─ Set report.deletedAt = now
│  │  ├─ Update metadata with new localVersionNumber
│  │  └─ Add operation to operations store
│  │
│  ├─ Update UI:
│  │  ├─ Hide report from view (soft delete)
│  │  ├─ Update pending counter
│  │  └─ Show success message
│  │
│  └─ Emit 'reportDeleted' event
│
└─ Ready for Stage 6: Sync engine processes delete
```

### Draft Auto-Save Flow

```
User editing draft report
│
├─ Keystroke/change detected
│
├─ 30-second auto-save timer started
│
├─ 30 seconds elapsed:
│  │
│  ├─ Check if changes made since last save
│  │
│  ├─ If changed:
│  │  ├─ Validate draft (partial validation)
│  │  ├─ Update draft in drafts store
│  │  ├─ Set updatedAt = now
│  │  ├─ Set lastAutoSaveAt = now
│  │  ├─ Update UI: "Last saved: now"
│  │  └─ Reset timer for next auto-save
│  │
│  └─ If not changed:
│     └─ Skip save; continue
│
└─ Repeat until user submits or closes
```

### Network Status Change Flow

```
Browser detects online event
│
├─ NetworkStatusMonitor receives 'online' event
│
├─ Debounce 1 second (prevent UI flickering)
│
├─ Confirm still online (re-check navigator.onLine)
│
├─ Update internal state: isOnline = true
│
├─ Emit 'statusChanged' event:
│  ├─ StatusIndicator updates UI
│  ├─ OfflineWarningBanner hides
│  ├─ PendingOperationsCounter shows count
│  └─ Emit 'online' event to app
│
├─ App detects 'online' event:
│  ├─ Query pending operations count
│  ├─ Show notification: "X changes ready to sync"
│  └─ Trigger sync (Stage 6)
│
└─ Continue with sync process
```

---

## 12. Component Interaction Patterns

### Context API Structure

```javascript
// src/context/OfflineContext.jsx

OfflineContext.Provider
  value={{
    // Data
    persistenceLayer,
    networkMonitor,
    
    // State
    isOnline,
    pendingOperationCount,
    lastSyncTime,
    
    // Methods
    createReport(reportData),
    updateReport(reportId, changes),
    deleteReport(reportId),
    saveDraft(draftData),
    getOperations(),
    
    // Events
    on(eventName, callback),  // 'statusChanged', 'operationQueued', etc.
    off(eventName, callback)
  }}
>
  <App />
</OfflineContext.Provider>

// Usage in components:
const { isOnline, pendingOperationCount } = useContext(OfflineContext)
```

### Component Update Flow

```
User Action
  │
  ├─ Call OfflineContext method
  │  │
  │  ├─ Validate input
  │  ├─ Persist to IndexedDB
  │  ├─ Queue operation (if offline or pending)
  │  ├─ Emit event
  │  └─ Return Promise
  │
  ├─ Component receives result
  │
  ├─ Update component state
  │
  ├─ Re-render
  │
  ├─ Other components listening for event update
  │
  └─ User sees consistent UI
```

---

## 13. Error Handling Paths

### Persistence Layer Errors

```
IndexedDB Operation
  │
  ├─ Success
  │  └─ Return result
  │
  ├─ QuotaExceededError
  │  ├─ Catch error
  │  ├─ Emit 'quotaExceeded' event
  │  ├─ Show user-friendly message
  │  ├─ Suggest cleanup
  │  └─ Throw PersistenceError('QUOTA_EXCEEDED')
  │
  ├─ InvalidStateError (DB not available)
  │  ├─ Allow read-only mode
  │  ├─ Block create/update/delete
  │  └─ Emit 'databaseUnavailable' event
  │
  ├─ TransactionInactiveError
  │  ├─ Retry operation
  │  ├─ If retry fails, throw error
  │  └─ Show: "Failed to save. Please try again."
  │
  └─ Unknown error
     ├─ Log error details
     ├─ Show generic message
     └─ Suggest refresh
```

### Validation Errors

```
Report Creation/Update
  │
  ├─ Validate all fields
  │
  ├─ Collect all errors
  │
  ├─ If errors exist:
  │  ├─ Do NOT persist
  │  ├─ Do NOT queue operation
  │  ├─ Display aggregate error message
  │  │  Example: "Title must be 10-200 chars. Description must be 20-2000 chars."
  │  └─ User can fix and retry
  │
  └─ If no errors:
     └─ Proceed with save
```

### Draft Auto-Save Errors

```
Auto-save triggered
  │
  ├─ Try to update draft
  │
  ├─ If fails (e.g., quota):
  │  ├─ Show error in UI: "Failed to save draft"
  │  ├─ Store error state
  │  ├─ Retry in 5 seconds
  │  └─ User can still submit form without auto-save
  │
  └─ If succeeds:
     └─ Update UI with save time
```

### Offline Context Error Recovery

```
If initialization fails:
  │
  ├─ IndexedDB unavailable:
  │  ├─ Continue with in-memory storage only
  │  ├─ Show warning: "Some offline features unavailable"
  │  ├─ Allow viewing, block create/edit/delete
  │  └─ Suggest refresh if persists
  │
  ├─ Service Worker failed:
  │  ├─ Continue without offline caching
  │  ├─ App still works online
  │  └─ User may need internet for initial load
  │
  └─ Network detection failed:
     ├─ Assume online (safe default)
     └─ Continue normally
```

---

## 14. Performance Considerations

### IndexedDB Query Performance

```
Query Performance Targets:
  - getAllReports() with 10,000 reports: < 100ms
  - getReportsByUserId() with index: < 50ms
  - getReportsByStatus() with index: < 50ms
  - Single report by ID: < 10ms

Achieved through:
  1. Proper indexing on frequently queried fields
  2. Pagination (limit/offset) for large result sets
  3. Lazy loading of attachments (not in reports store)
  4. Denormalization where appropriate
```

### Draft Auto-Save Performance

```
Auto-save Optimization:
  - 30-second interval: Good balance between data loss prevention and I/O
  - Only save if changes detected (dirty flag)
  - Don't block UI thread (async IndexedDB operations)
  - Debounce rapid changes
  - Show timestamp to confirm saves to user
```

### Service Worker Caching Performance

```
Asset Loading Performance:
  - First visit: Normal (network) + cache population
  - Subsequent visits: Cache-first (instant for versioned assets)
  - HTML updates: Network-first (always fresh)
  - Offline: Cache returns all cached assets instantly

Typical Load Times:
  - Online with cache: 500-800ms
  - Offline with cache: 200-400ms (no network latency)
  - First visit (no cache): Normal (depends on network)
```

### Operation Queue Performance

```
Queue Operations:
  - enqueue(): O(1) - append to store
  - getOperations(): O(n) - scan all operations
  - dequeue(): O(1) - remove by ID
  - getOperationsByReportId(): O(n) with index - fast lookup

Typical Counts:
  - < 100 pending operations: Negligible performance impact
  - 1000+ pending operations: Consider pagination in UI
```

### Memory Usage Considerations

```
In-Memory State:
  - Current user: 1-5 KB
  - Reports list (100 items): 100-500 KB
  - Drafts (5-10): 50-200 KB
  - Pending operations (< 100): 100-500 KB
  - Total typical: < 2 MB

This is well within browser memory limits.
IndexedDB doesn't hold data in memory; persistent storage only.
```

---

## 15. Testing Strategy Outline

### Unit Tests

```javascript
// PersistenceLayer Tests
describe('PersistenceLayer', () => {
  // Reports
  - createReport creates report with correct fields
  - readReport returns exact report
  - updateReport increments localVersionNumber
  - deleteReport soft-deletes correctly
  - getAllReports returns non-deleted sorted by date
  - getReportsByUserId filters correctly
  - getReportsByStatus filters correctly
  
  // Drafts
  - createDraft generates UUID
  - updateDraft sets lastAutoSaveAt
  - deleteDraft permanently removes
  - getAllDrafts returns sorted by updatedAt
  
  // Operations
  - addOperation maintains FIFO order
  - getOperations returns in creation order
  - removeOperation doesn't affect other operations
  - getOperationCount returns accurate count
  
  // Metadata
  - createMetadata initializes with correct versions
  - updateMetadata modifies fields correctly
  - incrementLocalVersion increments and updates timestamp
  
  // Concurrency
  - Multiple operations don't corrupt data
  - Transactions maintain consistency
})

// NetworkStatusMonitor Tests
describe('NetworkStatusMonitor', () => {
  - Initial status reflects navigator.onLine
  - 'online' event updates status
  - 'offline' event updates status
  - Debounce prevents rapid UI updates
  - Listeners receive callbacks
  - getStatus returns correct state
})

// OperationQueue Tests
describe('OperationQueue', () => {
  - Enqueue maintains FIFO order
  - Dequeue removes correct operation
  - Idempotency keys are unique
  - Operations include required metadata
  - Queue persists across reload
})

// StorageManager Tests
describe('StorageManager', () => {
  - getStorageStatus returns accurate percentages
  - Quota warning triggered at 80%
  - Quota critical triggered at 90%
  - cleanupOldData removes old items
  - estimateStorageNeeded calculates correctly
})
```

### Integration Tests

```javascript
// Offline Workflow Tests
describe('Offline Workflows', () => {
  - User creates report while offline
    1. Report stored in IndexedDB
    2. Operation queued
    3. UI shows pending badge
    4. Report appears in My Reports list
    5. Status indicator shows offline
  
  - User edits report while offline
    1. Original report loaded
    2. User makes changes
    3. Update operation created
    4. LocalVersionNumber incremented
    5. Report updated in display
    6. Pending counter increments
  
  - User saves draft offline
    1. Draft auto-saved every 30 seconds
    2. Timestamp updated
    3. Draft survives page refresh
    4. Submit converts draft to report
  
  - App transitions online
    1. Status indicator updates
    2. Pending operations still visible
    3. Ready for sync (Stage 6)
})

// Storage & Quota Tests
describe('Storage Management', () => {
  - Storage quota warning shows at threshold
  - User can still work near quota
  - Cleanup suggestions provided
  - Operations fail gracefully when quota exceeded
})

// PWA Tests
describe('PWA Functionality', () => {
  - Service worker installs correctly
  - Manifest loads correctly
  - App can be installed (browser dependent)
  - Offline page loads when cache missing
  - Assets cache according to strategy
})
```

### Manual Testing Checklist

```
Offline Functionality:
  ☐ Create report while offline → Operation queued
  ☐ Edit report while offline → Changes persisted
  ☐ Delete report while offline → Soft-deleted, queued
  ☐ Save draft while offline → Auto-saves every 30s
  ☐ Submit draft while offline → Creates report + operation
  ☐ View reports while offline → All local reports visible

Network Detection:
  ☐ Disconnect internet → Status changes to offline
  ☐ Reconnect internet → Status changes to online
  ☐ Intermittent connection → Status debounces correctly
  ☐ Status indicator updates → UI reflects current status
  ☐ Offline banner appears → Only when offline

Data Persistence:
  ☐ Close browser while offline → Data persists
  ☐ Reopen application → All data restored
  ☐ Refresh page while offline → Data survives
  ☐ Local storage quota near full → Warning shown

Storage Management:
  ☐ Query storage status → Accurate percentages
  ☐ Near quota (80%) → Warning appears
  ☐ Critical quota (90%) → Critical warning appears
  ☐ Cleanup suggested → User can free space

PWA:
  ☐ Service worker registers → Check DevTools
  ☐ Assets cache → DevTools Network shows cache
  ☐ Offline page loads → Navigate to uncached URL offline
  ☐ App installable → "Install" prompt appears
  ☐ Installed app works → Launch from home screen/app drawer

Browser DevTools Testing:
  ☐ Application tab → IndexedDB shows data
  ☐ Cache Storage → Service worker cache visible
  ☐ Network tab → Offline mode via throttling
  ☐ Console → Debug logging works
```

### Performance Testing

```javascript
// Measure IndexedDB query times
measure('getAllReports', () => {
  startTimer()
  await persistenceLayer.reports.getAllReports()
  logTime()  // Should be < 100ms
})

// Measure draft auto-save performance
measure('draftAutoSave', () => {
  startTimer()
  await persistenceLayer.drafts.updateDraft(draft)
  logTime()  // Should be < 50ms
})

// Measure initialization time
measure('appInitialization', () => {
  startTimer()
  await initializeOfflineFeatures()
  logTime()  // Should be < 5 seconds
})

// Measure UI responsiveness
measure('uiUpdateLatency', () => {
  // Time from operation queued to UI update
  startTimer()
  queue.addOperation(operation)
  waitForUIUpdate()
  logTime()  // Should be < 100ms
})
```

---

## 16. Data Model Relationships

### Entity Relationship Diagram

```
┌─────────────────┐
│    Reports      │
├─────────────────┤
│ id (PK)         │
│ userId (FK)     │───→ User (external)
│ assignee_id     │───→ User (external)
│ title           │
│ description     │
│ priority        │
│ status          │
│ location        │
│ coordinates     │
│ createdAt       │
│ updatedAt       │
│ isDeleted       │
│ ...             │
└────────┬────────┘
         │
         │ 1-to-many
         │
    ┌────▼──────────────┐
    │ Metadata           │
    ├────────────────────┤
    │ reportId (PK, FK)  │
    │ localVersionNum    │
    │ serverVersionNum   │
    │ syncStatus         │
    │ lastSyncedAt       │
    │ hasConflict        │
    │ pendingOpCount     │
    │ lastModifiedAt     │
    └────────────────────┘

    ┌────────────────────┐
    │ Operations         │
    ├────────────────────┤
    │ id (PK)            │
    │ reportId (FK)      │
    │ userId (FK)        │
    │ operationType      │
    │ reportData         │
    │ changes            │
    │ localVersionNum    │
    │ idempotencyKey     │
    │ status             │
    │ createdAt          │
    │ ...                │
    └────────────────────┘

┌─────────────────┐
│    Drafts       │
├─────────────────┤
│ id (PK)         │
│ userId (FK)     │───→ User (external)
│ title           │
│ description     │
│ priority        │
│ status          │
│ location        │
│ coordinates     │
│ createdAt       │
│ updatedAt       │
│ lastAutoSaveAt  │
│ ...             │
└─────────────────┘
```

### Data Flow to Stage 6

```
Stage 5 Creates:
  ├─ Reports (with sync metadata)
  ├─ Operations Queue
  └─ Metadata (version tracking)

Stage 6 Consumes:
  ├─ Operations Queue (FIFO order)
  ├─ Sync Metadata (version comparison)
  ├─ Reports (data to send to server)
  └─ Metadata (conflict detection)

Stage 6 Produces:
  ├─ Updated sync metadata
  ├─ Conflict flags
  └─ Removes operations from queue (after success)
```

---

## 17. Configuration and Environment

### Environment Variables

```bash
# .env.local (development)
VITE_API_BASE_URL=http://localhost:3001
VITE_DEBUG_MODE=true
VITE_OFFLINE_ENABLED=true
VITE_STORAGE_QUOTA_WARN_PERCENT=80
VITE_AUTO_SAVE_INTERVAL_MS=30000

# .env (production)
VITE_API_BASE_URL=https://api.fieldtracks.com
VITE_DEBUG_MODE=false
VITE_OFFLINE_ENABLED=true
VITE_STORAGE_QUOTA_WARN_PERCENT=80
VITE_AUTO_SAVE_INTERVAL_MS=30000
```

### Build Configuration

```javascript
// vite.config.js
export default {
  plugins: [react()],
  build: {
    // Enable content hashing for cache-busting
    rollupOptions: {
      output: {
        entryFileNames: '[name].[hash].js',
        chunkFileNames: '[name].[hash].js',
        assetFileNames: '[name].[hash][extname]'
      }
    }
  },
  // Service worker should not be hashed (always at /service-worker.js)
  // Handle separately in build script
}
```

---

## 18. Future Considerations (Stage 6+)

### Stage 6: Synchronization Integration

```
When Stage 6 is implemented:
  1. Operation Queue feeds Stage 6 sync engine
  2. Metadata guides conflict resolution
  3. Sync status updates propagate to UI
  4. Failed syncs update operation status
  5. Server updates modify local reports
  6. Versioning prevents conflicts
```

### Potential Enhancements

```
- Advanced conflict resolution UI
- Selective sync (choose which operations to sync first)
- Bandwidth-aware sync (defer large operations)
- Background sync API (sync continues after app closes)
- Encryption for sensitive local data
- Cross-device sync and conflict resolution
```

---

## 19. Summary

### Key Design Points

1. **Dexie.js + IndexedDB**: Reliable, efficient local storage with atomic transactions
2. **Four Object Stores**: Separation of concerns (reports, drafts, operations, metadata)
3. **Operation Queue**: FIFO queue with metadata for Stage 6 sync
4. **Service Worker**: Progressive enhancement with network-first HTML, cache-first assets
5. **Network Monitoring**: Accurate online/offline detection with debouncing
6. **Status Indicators**: User always knows sync state and pending operations
7. **Storage Management**: Quota awareness with user-friendly warnings
8. **Error Recovery**: Graceful degradation if features unavailable
9. **Data Persistence**: Survives browser closure and page refresh
10. **Foundation for Sync**: Clean, structured data ready for Stage 6

### File Structure (Post-Implementation)

```
frontend/src/
├── services/
│   ├── offline/
│   │   ├── OfflineDatabase.js       (Dexie setup)
│   │   ├── PersistenceLayer.js      (CRUD API)
│   │   ├── OperationQueue.js        (Operation management)
│   │   ├── MetadataManager.js       (Version tracking)
│   │   ├── NetworkStatusMonitor.js  (Online/offline detection)
│   │   ├── StorageManager.js        (Quota management)
│   │   └── DraftManager.js          (Draft handling)
│   └── sw/
│       ├── service-worker.js        (Service Worker)
│       └── cache-strategies.js      (Caching logic)
├── components/
│   ├── StatusIndicator.jsx
│   ├── PendingOperationsCounter.jsx
│   ├── OfflineWarningBanner.jsx
│   ├── DraftAutoSaveIndicator.jsx
│   └── DebugPanel.jsx (dev mode)
├── context/
│   └── OfflineContext.jsx
├── manifest.json
└── pages/
    ├── CreateReportPage.jsx
    ├── EditReportPage.jsx
    └── ...
```

---

## Error Handling

### Persistence Layer Errors

```javascript
// Error hierarchy
class PersistenceError extends Error {
  constructor(message, code, originalError)
  // Codes: QUOTA_EXCEEDED, NOT_AVAILABLE, NOT_FOUND, TRANSACTION_FAILED, etc.
}

// Error handling pattern in CRUD methods
try {
  await db.reports.add(report)
} catch (error) {
  if (error.name === 'QuotaExceededError') {
    throw new PersistenceError('Storage quota exceeded', 'QUOTA_EXCEEDED', error)
  } else if (error.name === 'InvalidStateError') {
    throw new PersistenceError('IndexedDB not available', 'NOT_AVAILABLE', error)
  } else if (error.name === 'TransactionInactiveError') {
    // Retry logic
    throw new PersistenceError('Transaction failed', 'TRANSACTION_FAILED', error)
  }
}
```

### Validation Error Handling

```javascript
// Aggregate errors, show all at once
function validateReport(report) {
  const errors = []
  
  if (report.title.length < 10) {
    errors.push({ field: 'title', message: 'Title must be at least 10 chars' })
  }
  if (report.description.length < 20) {
    errors.push({ field: 'description', message: 'Description must be at least 20 chars' })
  }
  
  if (errors.length > 0) {
    throw new ValidationError('Multiple validation errors', errors)
  }
}

// In component:
try {
  await createReport(reportData)
} catch (error) {
  if (error instanceof ValidationError) {
    // Display all errors together
    displayValidationErrors(error.errors)
  }
}
```

### Storage Quota Errors

```javascript
// User-friendly quota error handling
try {
  await persistenceLayer.updateReport(report)
} catch (error) {
  if (error.code === 'QUOTA_EXCEEDED') {
    showErrorMessage(
      'Unable to save locally. Device storage may be full. ' +
      'Please free up space and try again.',
      {
        actions: [
          { label: 'Clear Old Drafts', action: () => clearOldDrafts() },
          { label: 'View Storage Usage', action: () => showStoragePanel() }
        ]
      }
    )
  }
}
```

### Network Error Handling

```javascript
// Network errors don't prevent offline operation
// Operations are queued regardless of network status
class NetworkStatusMonitor {
  private emitStatusChange(isOnline) {
    // Debounce to avoid flickering
    clearTimeout(this.debounceTimeout)
    this.debounceTimeout = setTimeout(() => {
      // Only update if status is still the same
      if (this.isOnline === isOnline) {
        this.listeners.forEach(callback => callback(isOnline))
      }
    }, 1000)
  }
}
```

### Draft Auto-Save Error Recovery

```javascript
// Auto-save fails gracefully
async function autoSaveDraft(draftId) {
  try {
    await persistenceLayer.updateDraft(draft)
    updateUITimestamp('Last saved: now')
    failureCount = 0
  } catch (error) {
    failureCount++
    
    if (failureCount >= 3) {
      showWarning('Failed to auto-save draft after 3 attempts')
    } else {
      // Retry in 5 seconds
      scheduleRetry(5000)
    }
  }
}
```

### Initialization Error Recovery

```javascript
// Graceful degradation if components unavailable
async function initializeOfflineFeatures() {
  try {
    // Step 1: IndexedDB
    await offlineDb.initialize()
  } catch (error) {
    // Allow read-only mode without IndexedDB
    warn('IndexedDB not available, offline features disabled')
  }
  
  try {
    // Step 2: Service Worker
    await navigator.serviceWorker.register('/service-worker.js')
  } catch (error) {
    // Continue without SW
    info('Service Worker not available, offline caching disabled')
  }
  
  // Always continue to Step 3+
}
```

---

## Testing Strategy

### Unit Test Coverage

**PersistenceLayer Tests**
- CRUD operations on all stores (reports, drafts, operations, metadata)
- Index queries return correct results
- Soft delete logic preserves data
- LocalVersionNumber increments on updates
- SyncStatus transitions are valid
- Transaction atomicity (all-or-nothing)

**NetworkStatusMonitor Tests**
- Initial status reflects navigator.onLine
- Event listeners properly registered
- Debounce prevents rapid updates (1 second)
- getStatus returns current state

**OperationQueue Tests**
- Operations enqueued in FIFO order
- Dequeue removes correct operation
- Idempotency keys are unique and consistent
- Operations include all required metadata
- Queue persists across reload

**StorageManager Tests**
- getStorageStatus returns accurate percentages
- Quota warnings trigger at 80%
- Quota critical triggers at 90%
- cleanupOldData removes appropriate items
- Persistent storage requested when available

**Validation Tests**
- Title validation (10-200 chars)
- Description validation (20-2000 chars)
- Priority and status enum validation
- Aggregate errors reported together
- Empty/whitespace string detection

### Integration Tests

**Offline Workflow Tests**
- Create report offline → Report persisted, operation queued, UI updated
- Edit report offline → Changes persisted, metadata updated, counter incremented
- Delete report offline → Soft delete flagged, operation queued
- Save draft offline → Auto-saved every 30s, survives page refresh
- Submit draft → Converts to report, removes draft, creates operation

**Data Persistence Tests**
- Close browser → Data survives IndexedDB
- Reopen application → All data restored within 2 seconds
- Refresh page → Data persists and loads
- Corrupt local data → Graceful error handling

**Network Status Tests**
- Disconnect internet → Status changes to offline
- Reconnect internet → Status changes to online
- Intermittent connection → Debounce prevents flickering
- Status indicator updates → UI reflects current status
- Offline banner appears → Only when offline

**Storage Quota Tests**
- Query storage status → Accurate percentages
- Near quota (80%) → Warning displayed
- Critical quota (90%) → Critical warning displayed
- Cleanup suggested → User can free space
- Operation fails at quota → Graceful error message

### Manual Testing Scenarios

**Browser DevTools Testing**
- Application tab: Verify IndexedDB stores contain data
- Cache Storage: Verify Service Worker cache populated
- Network throttling: Test offline behavior
- Console: Verify debug logging
- Performance: Measure query times

**PWA Testing**
- Service worker installs correctly
- Manifest loads and displays correctly
- App installable (browser dependent)
- Offline page loads when cache missing
- Assets load from cache when offline

**Performance Testing**
- getAllReports() with 10,000 reports: < 100ms
- getReportsByUserId() with index: < 50ms
- Draft auto-save: < 50ms
- Application initialization: < 5 seconds
- UI updates after operation: < 100ms

### Why Correctness Properties (PBT) Are Not Applicable

**Stage 5 is not suitable for property-based testing** because:

1. **Infrastructure focus**: Offline caching, IndexedDB transactions, service worker registration are deterministic operations, not functions with meaningful input variation
2. **Configuration-based**: Storage quota management, caching strategies don't have universal properties that hold across generated inputs
3. **UI-driven**: Status indicators, banners, and auto-save notifications are UI rendering concerns, not computational properties
4. **External services**: Service Worker behavior is determined by the browser, not our code; we can't generate meaningful test variations
5. **One-shot operations**: Database initialization, service worker registration, network detection are single-execution operations without universal properties

**Testing approach instead**:
- **Unit tests**: Example-based tests for each service (PersistenceLayer CRUD, OperationQueue FIFO, etc.)
- **Snapshot tests**: UI component rendering
- **Integration tests**: End-to-end workflows (create report offline → operation queued → data persists → page refresh restores)
- **Manual testing**: Browser DevTools (IndexedDB inspection, cache verification, offline simulation)

---

## Conclusion

This design provides a robust foundation for offline-first functionality in FieldTracks. It emphasizes data durability, clear user communication, and seamless integration with Stage 6 synchronization. The architecture is modular, allowing independent testing of each component while maintaining consistency across the system.

The design balances complexity with clarity, using proven patterns (Dexie for IndexedDB, service workers for caching, context API for state management) while maintaining flexibility for future enhancements.
