# Design Document

## Offline Field Issue Tracker

---

## Overview

The Offline Field Issue Tracker is designed as a large-scale enterprise progressive web application (PWA) built on the PERN stack (PostgreSQL, Express, React, Node.js) with Dexie.js for client-side offline storage. The system prioritizes offline-first architecture with full bidirectional synchronization, AI-assisted duplicate detection, role-based conflict resolution, and comprehensive audit trails. It serves field workers and coordinators with distinct access patterns, with field worker changes given priority during conflict resolution.

**Key Design Principles:**
- Offline-first with eventual consistency
- Role-based conflict resolution (field worker priority)
- Three-way merge for intelligent synchronization
- Immutable audit trails with tamper detection
- Progressive enhancement (works offline, enhanced when online)
- Security by design (encryption at rest and in transit, RBAC)

---

## Architecture

### High-Level Architecture

The system is composed of three main layers:

1. **Client Layer (React PWA)**
   - Progressive web application with offline capability
   - Zustand state management for global state
   - Dexie.js for local IndexedDB storage
   - Service workers for offline support and app shell caching

2. **Server Layer (Express + Node.js)**
   - RESTful API for CRUD operations and synchronization
   - Service layer for business logic
   - Repository pattern for data access
   - Background jobs for duplicate detection and cleanup

3. **Database Layer (PostgreSQL)**
   - Normalized schema with version tracking
   - Immutable audit trails with hash chains
   - Spatial indexes for location-based queries
   - Full-text search indexes for duplicate detection

### Key Architectural Patterns

- **Three-Way Merge**: Local, Server, and Common Ancestor versions compared for intelligent conflict resolution
- **Role-Based Conflict Resolution**: Field worker changes preferred when conflicting with coordinator changes
- **Offline Queue**: Pending operations stored locally with exponential backoff retry
- **Event-Driven Sync**: Automatic synchronization triggered by connectivity changes
- **Immutable Audit Trails**: Hash chain verification for tamper detection

### 1.1 System Architecture Overview

### 1.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     FIELD WORKER DEVICE                          │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ REACT FRONTEND APPLICATION                                │ │
│  │  ├─ Report Components (Create, Edit, View, List)         │ │
│  │  ├─ Sync Status UI                                        │ │
│  │  ├─ Activity Log Viewer                                   │ │
│  │  └─ Authentication Module                                 │ │
│  └────────────────────────────────────────────────────────────┘ │
│                            │                                      │
│  ┌────────────────────────▼────────────────────────────────────┐ │
│  │ STATE MANAGEMENT LAYER (Zustand/Redux)                    │ │
│  │  ├─ Report Store (reports, filters, pagination)           │ │
│  │  ├─ Auth Store (user, tokens, permissions)                │ │
│  │  ├─ Sync Store (queue, status, conflicts)                 │ │
│  │  └─ UI Store (notifications, modals, loading)             │ │
│  └────────────────────────────────────────────────────────────┘ │
│                            │                                      │
│  ┌────────────────────────▼────────────────────────────────────┐ │
│  │ SERVICE LAYER                                              │ │
│  │  ├─ DexieService (local persistence)                      │ │
│  │  ├─ SyncService (conflict resolution, retry queue)        │ │
│  │  ├─ DuplicateDetectionService (Levenshtein, semantic)    │ │
│  │  ├─ CacheService (memory and app-shell caching)          │ │
│  │  └─ APIClient (HTTP requests, auth headers)              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                            │                                      │
│  ┌────────────────────────▼────────────────────────────────────┐ │
│  │ OFFLINE STORAGE LAYER (Dexie/IndexedDB)                   │ │
│  │  ├─ reports (local copies)                                │ │
│  │  ├─ activity_logs                                         │ │
│  │  ├─ sync_queue (pending operations)                       │ │
│  │  ├─ user_profiles (cached)                                │ │
│  │  ├─ sync_metadata (version tracking)                      │ │
│  │  └─ conflict_records                                      │ │
│  └────────────────────────────────────────────────────────────┘ │
│                            │                                      │
└────────────────────────────┼──────────────────────────────────────┘
                             │
                 NETWORK (Online/Offline)
                             │
┌────────────────────────────▼──────────────────────────────────────┐
│                  EXPRESS BACKEND (Node.js)                         │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ API ROUTES LAYER                                           │  │
│  │  ├─ /api/v1/reports (GET, POST, PUT, DELETE)             │  │
│  │  ├─ /api/v1/sync (POST)                                  │  │
│  │  ├─ /api/v1/duplicates (GET, POST)                       │  │
│  │  ├─ /api/v1/users (GET, POST)                            │  │
│  │  └─ /api/v1/auth (login, logout, refresh)                │  │
│  └────────────────────────────────────────────────────────────┘  │
│                            │                                       │
│  ┌────────────────────────▼────────────────────────────────────┐  │
│  │ MIDDLEWARE LAYER                                           │  │
│  │  ├─ Authentication (JWT verification)                     │  │
│  │  ├─ Authorization (RBAC enforcement)                      │  │
│  │  ├─ Input Validation                                      │  │
│  │  ├─ Error Handling                                        │  │
│  │  └─ Logging & Monitoring                                  │  │
│  └────────────────────────────────────────────────────────────┘  │
│                            │                                       │
│  ┌────────────────────────▼────────────────────────────────────┐  │
│  │ SERVICE LAYER                                              │  │
│  │  ├─ ReportService (CRUD, versioning)                      │  │
│  │  ├─ SyncService (merge, conflict resolution)              │  │
│  │  ├─ DuplicateDetectionService (async scanning)            │  │
│  │  ├─ ActivityLogService (append-only operations)           │  │
│  │  ├─ AuditTrailService (immutable hash chain)              │  │
│  │  ├─ AuthService (credential validation, JWT generation)   │  │
│  │  └─ NotificationService (Coordinators)                    │  │
│  └────────────────────────────────────────────────────────────┘  │
│                            │                                       │
│  ┌────────────────────────▼────────────────────────────────────┐  │
│  │ DATA PERSISTENCE LAYER                                     │  │
│  │  ├─ ReportRepository                                       │  │
│  │  ├─ ActivityLogRepository                                  │  │
│  │  ├─ AuditTrailRepository                                   │  │
│  │  ├─ SyncMetadataRepository                                 │  │
│  │  ├─ ConflictRecordRepository                               │  │
│  │  └─ UserRepository                                         │  │
│  └────────────────────────────────────────────────────────────┘  │
│                            │                                       │
│  ┌────────────────────────▼────────────────────────────────────┐  │
│  │ BACKGROUND JOBS / QUEUE                                    │  │
│  │  ├─ DuplicateDetectionJob (async scan, 5-min intervals)   │  │
│  │  ├─ SyncQueueMonitor (retry management)                   │  │
│  │  ├─ ActivityLogArchivingJob (> 90 days)                   │  │
│  │  └─ AuditTrailVerificationJob (tamper detection)          │  │
│  └────────────────────────────────────────────────────────────┘  │
└────────────────────────────┬──────────────────────────────────────┘
                             │
┌────────────────────────────▼──────────────────────────────────────┐
│          DATABASE LAYER (PostgreSQL 14+)                           │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ CORE TABLES                                                │  │
│  │  ├─ users (email, password_hash, role, created_at)        │  │
│  │  ├─ reports (title, description, location, status, etc.)  │  │
│  │  ├─ activity_logs (action, user_id, report_id, etc.)      │  │
│  │  ├─ audit_trails (immutable chain, hash, signature)       │  │
│  │  ├─ sync_metadata (report_id, version, last_sync_at)      │  │
│  │  ├─ conflict_records (report_id, local_version, etc.)     │  │
│  │  ├─ duplicate_candidates (pair_id, score, method)         │  │
│  │  └─ deduplication_requests (status, resolution)           │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ INDEXES                                                    │  │
│  │  ├─ reports (creator_id, status, created_at)              │  │
│  │  ├─ reports (location, status for spatial queries)         │  │
│  │  ├─ activity_logs (report_id, user_id, action_type)       │  │
│  │  ├─ sync_metadata (report_id, last_sync_at)               │  │
│  │  └─ audit_trails (report_id, action_type for verification)│  │
│  └────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

---

## Components and Interfaces

### Frontend Components

**UI Components:**
- ReportForm: Handles creation and editing of reports with validation
- ReportList: Displays paginated list with filters and search
- ReportViewer: Read-only display of report details
- ActivityTimeline: Chronological view of modifications
- DuplicateWarningAlert: Alerts user to potential duplicates during creation
- SyncStatusIndicator: Shows sync queue status and last sync time
- NetworkStatusIndicator: Visual indicator of online/offline status
- ConflictResolutionModal: User interface for resolving conflicts

**Service Components:**
- DexieService: IndexedDB operations (CRUD, querying, cleanup)
- SyncService: Bidirectional sync with conflict detection
- APIClient: HTTP client with auth token management
- DuplicateDetectionService: Levenshtein and semantic analysis
- CacheService: In-memory and localStorage caching
- NotificationService: Toast and modal notifications

### Backend Services

**Core Services:**
- ReportService: Report CRUD and versioning logic
- SyncService: Three-way merge and conflict resolution
- DuplicateDetectionService: Async duplicate scanning
- ActivityLogService: Append-only operation logging
- AuditTrailService: Immutable audit trail creation and verification
- AuthService: Authentication, JWT generation, password hashing
- NotificationService: Notifications for events

### API Interfaces

**Request/Response Types:**

```typescript
// Report operations
interface CreateReportRequest {
  title: string;
  description: string;
  location: { lat: number; lng: number; address?: string };
  priority: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  createdNetworkStatus: 'online' | 'offline';
}

interface ReportResponse {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'duplicate' | 'invalid';
  creatorId: string;
  lastModifierId?: string;
  createdAt: string;
  modifiedAt: string;
  serverVersionNumber: number;
  localVersionNumber: number;
  conflictFlag: boolean;
  pendingSync: boolean;
}

// Sync operations
interface SyncRequest {
  clientTimestamp: string;
  deviceId: string;
  networkStatus: 'online' | 'offline';
  operations: SyncOperation[];
}

interface SyncOperation {
  operationType: 'create' | 'update' | 'delete';
  reportId: string;
  localVersionNumber?: number;
  serverVersionNumber?: number;
  data: Partial<Report>;
}

interface SyncResponse {
  syncId: string;
  timestamp: string;
  operations: SyncOperationResult[];
  conflictCount: number;
  successCount: number;
  failureCount: number;
}

// Authentication
interface LoginRequest {
  email: string;
  password: string;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; role: string };
  expiresIn: number;
}

// Duplicate detection
interface DuplicateCandidate {
  id: string;
  reportId1: string;
  reportId2: string;
  levenshteinScore?: number;
  semanticScore?: number;
  combinedScore: number;
  detectionMethod: 'levenshtein' | 'semantic' | 'both';
  status: 'pending' | 'confirmed' | 'rejected' | 'consolidated';
}
```

---

## Data Models

### User Model

```typescript
interface User {
  id: string; // UUID
  email: string;
  passwordHash: string; // PBKDF2 hashed
  firstName: string;
  lastName: string;
  role: 'field_worker' | 'coordinator' | 'admin';
  isActive: boolean;
  deviceVerificationEnabled: boolean;
  twoFactorEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}
```

### Report Model

```typescript
interface Report {
  id: string; // UUID or temp UUID offline
  title: string; // 10-200 chars
  description: string; // 20-2000 chars
  location: {
    lat: number; // -90 to 90
    lng: number; // -180 to 180
    address?: string;
  };
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'duplicate' | 'invalid';
  category: string;
  
  // Versioning
  localVersionNumber: number;
  serverVersionNumber: number;
  
  // Ownership
  creatorId: string;
  createdAt: Date;
  createdDeviceId: string;
  createdNetworkStatus: 'online' | 'offline';
  
  // Modifications
  lastModifierId?: string;
  modifiedAt: Date;
  modifiedDeviceId?: string;
  
  // Soft delete
  isDeleted: boolean;
  deletedBy?: string;
  deletedAt?: Date;
  deletionReason?: string;
  
  // Resolution
  resolvedAt?: Date;
  resolutionNotes?: string;
  
  // Duplicate tracking
  duplicateOfId?: string;
  
  // Sync metadata
  pendingSync: boolean;
  conflictFlag: boolean;
  duplicateWarningAcknowledged: boolean;
}
```

### Activity Log Model

```typescript
interface ActivityLog {
  id: string; // UUID
  reportId: string;
  actionType: 'create' | 'update' | 'delete' | 'status_change' | 'sync' | 'duplicate_detection' | 'conflict_resolution';
  userId: string;
  timestamp: Date;
  deviceId: string;
  
  // Field changes
  fieldModified?: string;
  oldValue?: any;
  newValue?: any;
  
  // Sync details
  syncId?: string;
  syncDurationMs?: number;
  operationCount?: number;
  conflictCount?: number;
  syncStatus?: 'success' | 'partial' | 'failed';
  
  // Duplicate detection details
  detectionMethod?: 'levenshtein' | 'semantic';
  similarityScore?: number;
  candidateReports?: string[];
  
  networkStatus: 'online' | 'offline';
}
```

### Conflict Record Model

```typescript
interface ConflictRecord {
  id: string; // UUID
  reportId: string;
  
  localVersionNumber: number;
  serverVersionNumber: number;
  
  localVersionData: Report;
  serverVersionData: Report;
  ancestorVersionData?: Report;
  
  resolutionStrategy?: 'local_wins' | 'server_wins' | 'merged' | 'manual_review';
  resolvedBy?: string;
  resolvedAt?: Date;
  
  finalVersionNumber?: number;
  finalVersionData?: Report;
  
  createdAt: Date;
  status: 'pending' | 'resolved' | 'escalated';
}
```

### Audit Trail Model

```typescript
interface AuditTrail {
  id: string; // UUID
  reportId: string;
  
  actionType: string;
  userId: string;
  timestamp: Date;
  
  // Hash chain for immutability
  previousHash?: string; // SHA-256 of previous entry
  currentHash: string; // SHA-256 of this entry + data
  
  entryData: any; // Full serialized entry
  
  tamperDetected: boolean;
  tamperAlertSentAt?: Date;
  
  canBeDeletedAt: Date; // 7 days after creation
  deletionRequestedBy?: string;
  deletionApprovedBy?: string;
  deletionReason?: string;
}
```

### Sync Metadata Model

```typescript
interface SyncMetadata {
  id: string; // UUID
  reportId: string;
  
  localVersionNumber: number;
  serverVersionNumber: number;
  commonAncestorVersion?: number;
  
  lastSyncAt?: Date;
  lastSyncDeviceId?: string;
  
  pendingSync: boolean;
  syncAttemptCount: number;
  
  nextRetryAt?: Date;
}
```

### Duplicate Candidate Model

```typescript
interface DuplicateCandidate {
  id: string; // UUID
  
  reportId1: string; // Always < reportId2 for ordering
  reportId2: string;
  
  levenshteinScore?: number; // 0-100
  semanticScore?: number; // 0-100
  combinedScore: number; // 0-100
  
  detectionMethod: 'levenshtein' | 'semantic' | 'both';
  detectedAt: Date;
  
  status: 'pending' | 'confirmed' | 'rejected' | 'consolidated';
  reviewedBy?: string;
  reviewedAt?: Date;
  
  primaryReportId?: string;
  consolidatedAt?: Date;
}
```

---

## 2. Frontend Architecture

### 2.1 React Component Hierarchy

```
App
├─ AuthLayout
│  ├─ LoginForm
│  └─ PasswordResetFlow
├─ MainLayout
│  ├─ Navbar
│  │  ├─ SyncStatusIndicator
│  │  ├─ NetworkStatusIndicator
│  │  └─ UserMenu
│  ├─ Sidebar
│  │  ├─ NavigationLinks
│  │  └─ QuickStats
│  ├─ MainContent
│  │  ├─ ReportListPage
│  │  │  ├─ ReportFilters
│  │  │  ├─ ReportTable
│  │  │  │  └─ ReportRow (clickable)
│  │  │  └─ Pagination
│  │  ├─ ReportDetailPage
│  │  │  ├─ ReportViewer
│  │  │  ├─ ReportEditor
│  │  │  ├─ ActivityTimeline
│  │  │  └─ ConflictResolutionModal (if needed)
│  │  ├─ ReportCreatePage
│  │  │  ├─ ReportForm
│  │  │  ├─ DuplicateWarningAlert
│  │  │  └─ FormValidationSummary
│  │  ├─ DuplicateReviewPage (Coordinators only)
│  │  │  ├─ DuplicatePairViewer
│  │  │  ├─ ConsolidationDialog
│  │  │  └─ DuplicateQueueTable
│  │  ├─ AdminDashboard
│  │  │  ├─ UserManagement
│  │  │  ├─ AuditTrailViewer
│  │  │  ├─ SystemConfiguration
│  │  │  └─ Analytics
│  │  └─ SyncQueueViewer
│  │     ├─ PendingOperationsList
│  │     └─ RetryControls
│  └─ NotificationCenter
│     ├─ ToastNotifications
│     └─ ModalAlerts
└─ ErrorBoundary
```

### 2.2 Folder Structure

```
frontend/
├─ public/
│  ├─ index.html
│  ├─ manifest.json (PWA manifest)
│  ├─ service-worker.js
│  └─ app-shell.html (cached app shell)
│
├─ src/
│  ├─ index.tsx
│  ├─ App.tsx
│  ├─ App.css
│  │
│  ├─ components/
│  │  ├─ auth/
│  │  │  ├─ LoginForm.tsx
│  │  │  ├─ LogoutButton.tsx
│  │  │  └─ PasswordResetFlow.tsx
│  │  ├─ reports/
│  │  │  ├─ ReportForm.tsx
│  │  │  ├─ ReportViewer.tsx
│  │  │  ├─ ReportEditor.tsx
│  │  │  ├─ ReportList.tsx
│  │  │  ├─ ReportFilters.tsx
│  │  │  ├─ ReportRow.tsx
│  │  │  └─ DuplicateWarningAlert.tsx
│  │  ├─ sync/
│  │  │  ├─ SyncStatusIndicator.tsx
│  │  │  ├─ NetworkStatusIndicator.tsx
│  │  │  ├─ SyncQueueViewer.tsx
│  │  │  └─ ConflictResolutionModal.tsx
│  │  ├─ duplicates/
│  │  │  ├─ DuplicatePairViewer.tsx
│  │  │  ├─ DuplicateQueueTable.tsx
│  │  │  └─ ConsolidationDialog.tsx
│  │  ├─ activity/
│  │  │  ├─ ActivityTimeline.tsx
│  │  │  ├─ ActivityLog.tsx
│  │  │  └─ AuditTrailViewer.tsx
│  │  ├─ admin/
│  │  │  ├─ AdminDashboard.tsx
│  │  │  ├─ UserManagement.tsx
│  │  │  ├─ SystemConfiguration.tsx
│  │  │  └─ Analytics.tsx
│  │  ├─ layout/
│  │  │  ├─ Navbar.tsx
│  │  │  ├─ Sidebar.tsx
│  │  │  ├─ MainLayout.tsx
│  │  │  └─ ErrorBoundary.tsx
│  │  └─ common/
│  │     ├─ LoadingSpinner.tsx
│  │     ├─ Modal.tsx
│  │     ├─ NotificationCenter.tsx
│  │     ├─ Pagination.tsx
│  │     └─ FormInput.tsx
│  │
│  ├─ hooks/
│  │  ├─ useAuth.ts (login, logout, role check)
│  │  ├─ useReports.ts (CRUD operations)
│  │  ├─ useDexie.ts (IndexedDB operations)
│  │  ├─ useSync.ts (sync status, manual retry)
│  │  ├─ useDuplicateDetection.ts (client-side detection)
│  │  ├─ useNetworkStatus.ts (online/offline detection)
│  │  ├─ useLocalStorage.ts (encrypted local storage)
│  │  └─ usePagination.ts (pagination logic)
│  │
│  ├─ services/
│  │  ├─ dexieService.ts
│  │  │  ├─ initialize()
│  │  │  ├─ addReport(report)
│  │  │  ├─ updateReport(id, changes)
│  │  │  ├─ getReport(id)
│  │  │  ├─ getAllReports(filter)
│  │  │  ├─ deleteReport(id)
│  │  │  └─ clearOldRecords(olderThanDays)
│  │  │
│  │  ├─ syncService.ts
│  │  │  ├─ initializeSync()
│  │  │  ├─ triggerSync()
│  │  │  ├─ resolveConflict(reportId, strategy)
│  │  │  ├─ getQueueStatus()
│  │  │  ├─ retryFailedOperations()
│  │  │  └─ calculateThreeWayMerge()
│  │  │
│  │  ├─ apiClient.ts
│  │  │  ├─ setAuthToken(token)
│  │  │  ├─ get(endpoint, options)
│  │  │  ├─ post(endpoint, data, options)
│  │  │  ├─ put(endpoint, data, options)
│  │  │  ├─ delete(endpoint, options)
│  │  │  └─ uploadFile(endpoint, file)
│  │  │
│  │  ├─ authService.ts
│  │  │  ├─ login(email, password)
│  │  │  ├─ logout()
│  │  │  ├─ refreshToken()
│  │  │  ├─ verifyNewDevice(email, code)
│  │  │  ├─ resetPassword(email, token, newPassword)
│  │  │  └─ getCurrentUser()
│  │  │
│  │  ├─ duplicateDetectionService.ts
│  │  │  ├─ calculateLevenshteinDistance(str1, str2)
│  │  │  ├─ findSimilarReports(newReport, threshold)
│  │  │  └─ performSemanticAnalysis(text)
│  │  │
│  │  ├─ cacheService.ts
│  │  │  ├─ setCache(key, value, ttl)
│  │  │  ├─ getCache(key)
│  │  │  ├─ invalidateCache(key)
│  │  │  └─ clearExpiredCache()
│  │  │
│  │  └─ notificationService.ts
│  │     ├─ showNotification(type, message)
│  │     ├─ showError(error)
│  │     └─ showSuccess(message)
│  │
│  ├─ stores/
│  │  ├─ authStore.ts (Zustand)
│  │  │  ├─ user
│  │  │  ├─ tokens
│  │  │  ├─ permissions
│  │  │  ├─ setUser()
│  │  │  ├─ setTokens()
│  │  │  └─ clearAuth()
│  │  │
│  │  ├─ reportStore.ts (Zustand)
│  │  │  ├─ reports[]
│  │  │  ├─ currentReport
│  │  │  ├─ filters
│  │  │  ├─ setReports()
│  │  │  ├─ addReport()
│  │  │  ├─ updateReport()
│  │  │  └─ setFilters()
│  │  │
│  │  ├─ syncStore.ts (Zustand)
│  │  │  ├─ queueLength
│  │  │  ├─ isSyncing
│  │  │  ├─ lastSyncTime
│  │  │  ├─ conflicts[]
│  │  │  ├─ setSyncing()
│  │  │  ├─ addToQueue()
│  │  │  └─ updateConflict()
│  │  │
│  │  ├─ uiStore.ts (Zustand)
│  │  │  ├─ notifications[]
│  │  │  ├─ isLoading
│  │  │  ├─ addNotification()
│  │  │  └─ dismissNotification()
│  │  │
│  │  └─ networkStore.ts (Zustand)
│  │     ├─ isOnline
│  │     └─ setOnline()
│  │
│  ├─ types/
│  │  ├─ index.ts (re-exports all types)
│  │  ├─ report.ts
│  │  ├─ user.ts
│  │  ├─ sync.ts
│  │  ├─ activity.ts
│  │  ├─ audit.ts
│  │  └─ api.ts
│  │
│  ├─ utils/
│  │  ├─ validators.ts
│  │  ├─ formatters.ts (dates, locations)
│  │  ├─ encryption.ts (client-side encryption)
│  │  ├─ levenshtein.ts
│  │  ├─ localStorage.ts (with encryption)
│  │  ├─ logger.ts
│  │  └─ errorHandler.ts
│  │
│  ├─ constants/
│  │  ├─ api.ts (endpoints, timeouts)
│  │  ├─ limits.ts (validation rules)
│  │  ├─ statuses.ts (report statuses)
│  │  └─ roles.ts (permissions)
│  │
│  └─ __tests__/
│     ├─ services/
│     ├─ stores/
│     ├─ hooks/
│     └─ components/
```

### 2.3 State Management with Zustand

```typescript
// authStore.ts
export interface AuthStore {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  permissions: Permission[];
  isAuthenticated: boolean;
  
  setUser: (user: User) => void;
  setTokens: (access: string, refresh: string) => void;
  setPermissions: (perms: Permission[]) => void;
  clearAuth: () => void;
  hasPermission: (action: string) => boolean;
}

// reportStore.ts
export interface ReportStore {
  reports: Report[];
  currentReport: Report | null;
  filters: ReportFilter;
  isLoading: boolean;
  pageSize: number;
  currentPage: number;
  totalCount: number;
  
  setReports: (reports: Report[]) => void;
  addReport: (report: Report) => void;
  updateReport: (id: string, changes: Partial<Report>) => void;
  deleteReport: (id: string) => void;
  setCurrentReport: (report: Report | null) => void;
  setFilters: (filters: ReportFilter) => void;
  setLoading: (loading: boolean) => void;
  setPagination: (page: number, pageSize: number, total: number) => void;
}

// syncStore.ts
export interface SyncStore {
  queueLength: number;
  isSyncing: boolean;
  lastSyncTime: Date | null;
  syncProgress: number; // 0-100
  conflicts: ConflictRecord[];
  failedOperations: QueuedOperation[];
  
  setSyncing: (syncing: boolean) => void;
  setQueueLength: (length: number) => void;
  setLastSyncTime: (time: Date) => void;
  setSyncProgress: (progress: number) => void;
  addConflict: (conflict: ConflictRecord) => void;
  resolveConflict: (conflictId: string) => void;
  addFailedOperation: (op: QueuedOperation) => void;
}
```

### 2.4 Key Services

#### DexieService
```typescript
// dexieService.ts
class DexieService {
  private db: Dexie;
  
  async initialize(): Promise<void>;
  async addReport(report: Report): Promise<void>;
  async updateReport(id: string, changes: Partial<Report>): Promise<void>;
  async getReport(id: string): Promise<Report | undefined>;
  async getAllReports(filter?: ReportFilter): Promise<Report[]>;
  async deleteReport(id: string): Promise<void>;
  async getQueuedOperations(): Promise<QueuedOperation[]>;
  async addToQueue(operation: QueuedOperation): Promise<void>;
  async removeFromQueue(operationId: string): Promise<void>;
  async getSyncMetadata(reportId: string): Promise<SyncMetadata>;
  async updateSyncMetadata(reportId: string, metadata: SyncMetadata): Promise<void>;
  async clearOldRecords(olderThanDays: number): Promise<number>;
  async getStorageUsage(): Promise<{ used: number; quota: number }>;
}
```

#### SyncService
```typescript
// syncService.ts
class SyncService {
  async initializeSync(): Promise<void>;
  async triggerSync(): Promise<SyncResult>;
  async calculateThreeWayMerge(
    local: Report,
    server: Report,
    ancestor: Report
  ): Promise<Report>;
  async resolveConflict(
    reportId: string,
    strategy: 'local' | 'server' | 'merged'
  ): Promise<void>;
  async retryFailedOperations(): Promise<void>;
  async getQueueStatus(): Promise<QueueStatus>;
  
  private async batchSync(): Promise<void>;
  private async applyExponentialBackoff(attemptCount: number): Promise<number>;
  private async handleConflict(report: Report): Promise<void>;
}
```

#### APIClient
```typescript
// apiClient.ts
class APIClient {
  private baseUrl: string;
  private authToken: string | null;
  private refreshToken: string | null;
  
  async get<T>(endpoint: string, options?: RequestInit): Promise<T>;
  async post<T>(endpoint: string, data: any, options?: RequestInit): Promise<T>;
  async put<T>(endpoint: string, data: any, options?: RequestInit): Promise<T>;
  async delete<T>(endpoint: string, options?: RequestInit): Promise<T>;
  async uploadFile(endpoint: string, file: File): Promise<any>;
  
  setAuthToken(token: string): void;
  setRefreshToken(token: string): void;
  
  private async refreshAccessToken(): Promise<void>;
  private async handleResponse<T>(response: Response): Promise<T>;
  private async handleError(error: any): Promise<never>;
  private addAuthHeaders(headers: HeadersInit): HeadersInit;
}
```

---

## 3. Backend Architecture

### 3.1 Express Application Structure

```typescript
// server.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { authMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/logger';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({ credentials: true, origin: process.env.FRONTEND_URL }));

// Parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Logging middleware
app.use(requestLogger);

// API Routes
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/reports', authMiddleware, require('./routes/reports'));
app.use('/api/v1/sync', authMiddleware, require('./routes/sync'));
app.use('/api/v1/duplicates', authMiddleware, require('./routes/duplicates'));
app.use('/api/v1/users', authMiddleware, require('./routes/users'));
app.use('/api/v1/admin', authMiddleware, require('./routes/admin'));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Error handling middleware
app.use(errorHandler);

export default app;
```

### 3.2 Folder Structure

```
backend/
├─ src/
│  ├─ index.ts (entry point)
│  ├─ server.ts
│  ├─ config/
│  │  ├─ database.ts (PostgreSQL connection)
│  │  ├─ env.ts (environment variables)
│  │  ├─ redis.ts (optional caching)
│  │  └─ logger.ts (Winston/Pino)
│  │
│  ├─ routes/
│  │  ├─ auth.ts
│  │  │  ├─ POST /login
│  │  │  ├─ POST /logout
│  │  │  ├─ POST /refresh
│  │  │  ├─ POST /register
│  │  │  ├─ POST /reset-password
│  │  │  └─ POST /verify-device
│  │  │
│  │  ├─ reports.ts
│  │  │  ├─ GET / (list with filters)
│  │  │  ├─ GET /:id (single report)
│  │  │  ├─ POST / (create)
│  │  │  ├─ PUT /:id (update)
│  │  │  ├─ DELETE /:id (soft delete)
│  │  │  └─ POST /:id/restore (restore deleted)
│  │  │
│  │  ├─ sync.ts
│  │  │  ├─ POST / (bidirectional sync)
│  │  │  ├─ POST /conflict-resolution (resolve)
│  │  │  └─ GET /status (queue status)
│  │  │
│  │  ├─ duplicates.ts
│  │  │  ├─ GET / (list candidates)
│  │  │  ├─ GET /:id (single pair)
│  │  │  ├─ POST /:id/confirm (confirm duplicate)
│  │  │  ├─ POST /:id/reject (reject)
│  │  │  └─ POST /:id/consolidate (merge)
│  │  │
│  │  ├─ users.ts
│  │  │  ├─ GET / (list users)
│  │  │  ├─ GET /me (current user)
│  │  │  ├─ PUT /me (update profile)
│  │  │  └─ PUT /:id (admin only)
│  │  │
│  │  └─ admin.ts
│  │     ├─ GET /users
│  │     ├─ POST /users
│  │     ├─ DELETE /users/:id
│  │     ├─ GET /audit-trails
│  │     ├─ GET /system-config
│  │     ├─ PUT /system-config
│  │     └─ GET /analytics
│  │
│  ├─ middleware/
│  │  ├─ auth.ts
│  │  │  ├─ verifyJWT()
│  │  │  ├─ requireRole()
│  │  │  └─ checkPermission()
│  │  │
│  │  ├─ validation.ts
│  │  │  ├─ validateReportInput()
│  │  │  ├─ validateEmail()
│  │  │  ├─ validatePassword()
│  │  │  └─ sanitizeInput()
│  │  │
│  │  ├─ errorHandler.ts
│  │  ├─ requestLogger.ts
│  │  ├─ rateLimiter.ts
│  │  └─ corsHandler.ts
│  │
│  ├─ controllers/
│  │  ├─ authController.ts
│  │  │  ├─ login()
│  │  │  ├─ logout()
│  │  │  ├─ refreshToken()
│  │  │  └─ resetPassword()
│  │  │
│  │  ├─ reportController.ts
│  │  │  ├─ listReports()
│  │  │  ├─ getReport()
│  │  │  ├─ createReport()
│  │  │  ├─ updateReport()
│  │  │  ├─ deleteReport()
│  │  │  └─ restoreReport()
│  │  │
│  │  ├─ syncController.ts
│  │  │  ├─ sync()
│  │  │  ├─ resolveConflict()
│  │  │  └─ getSyncStatus()
│  │  │
│  │  ├─ duplicateController.ts
│  │  │  ├─ listCandidates()
│  │  │  ├─ getCandidate()
│  │  │  ├─ confirmDuplicate()
│  │  │  ├─ rejectDuplicate()
│  │  │  └─ consolidateDuplicates()
│  │  │
│  │  ├─ userController.ts
│  │  └─ adminController.ts
│  │
│  ├─ services/
│  │  ├─ reportService.ts
│  │  │  ├─ createReport()
│  │  │  ├─ updateReport()
│  │  │  ├─ getReport()
│  │  │  ├─ listReports()
│  │  │  ├─ deleteReport()
│  │  │  └─ restoreReport()
│  │  │
│  │  ├─ syncService.ts
│  │  │  ├─ processSyncRequest()
│  │  │  ├─ calculateThreeWayMerge()
│  │  │  ├─ detectConflict()
│  │  │  ├─ resolveConflict()
│  │  │  └─ updateClientVersions()
│  │  │
│  │  ├─ duplicateDetectionService.ts
│  │  │  ├─ scanForDuplicates()
│  │  │  ├─ calculateLevenshteinDistance()
│  │  │  ├─ performSemanticAnalysis()
│  │  │  ├─ findCandidates()
│  │  │  └─ consolidateDuplicates()
│  │  │
│  │  ├─ activityLogService.ts
│  │  │  ├─ logActivity()
│  │  │  ├─ getActivityLog()
│  │  │  ├─ archiveOldLogs()
│  │  │  └─ queryActivityLogs()
│  │  │
│  │  ├─ auditTrailService.ts
│  │  │  ├─ createAuditEntry()
│  │  │  ├─ verifyIntegrity()
│  │  │  ├─ generateAuditReport()
│  │  │  └─ detectTamper()
│  │  │
│  │  ├─ authService.ts
│  │  │  ├─ hashPassword()
│  │  │  ├─ verifyPassword()
│  │  │  ├─ generateJWT()
│  │  │  ├─ verifyJWT()
│  │  │  ├─ generateRefreshToken()
│  │  │  └─ createNewDeviceVerification()
│  │  │
│  │  ├─ userService.ts
│  │  │  ├─ createUser()
│  │  │  ├─ getUser()
│  │  │  ├─ updateUser()
│  │  │  ├─ deleteUser()
│  │  │  ├─ setRole()
│  │  │  └─ listUsers()
│  │  │
│  │  └─ notificationService.ts
│  │     ├─ notifyDuplicateCandidate()
│  │     ├─ notifyConflictReview()
│  │     └─ notifyAdmins()
│  │
│  ├─ models/
│  │  ├─ User.ts
│  │  ├─ Report.ts
│  │  ├─ ActivityLog.ts
│  │  ├─ AuditTrail.ts
│  │  ├─ SyncMetadata.ts
│  │  ├─ ConflictRecord.ts
│  │  ├─ DuplicateCandidate.ts
│  │  └─ DeduplicationRequest.ts
│  │
│  ├─ repositories/
│  │  ├─ BaseRepository.ts (abstract base)
│  │  ├─ UserRepository.ts
│  │  ├─ ReportRepository.ts
│  │  ├─ ActivityLogRepository.ts
│  │  ├─ AuditTrailRepository.ts
│  │  ├─ SyncMetadataRepository.ts
│  │  ├─ ConflictRecordRepository.ts
│  │  ├─ DuplicateCandidateRepository.ts
│  │  └─ DeduplicationRequestRepository.ts
│  │
│  ├─ jobs/
│  │  ├─ DuplicateDetectionJob.ts
│  │  │  └─ run() (every 5 minutes)
│  │  │
│  │  ├─ SyncQueueMonitorJob.ts
│  │  │  └─ run() (every 1 minute)
│  │  │
│  │  ├─ ActivityLogArchivingJob.ts
│  │  │  └─ run() (nightly)
│  │  │
│  │  └─ AuditTrailVerificationJob.ts
│  │     └─ run() (hourly)
│  │
│  ├─ utils/
│  │  ├─ validators.ts
│  │  ├─ formatters.ts
│  │  ├─ encryption.ts
│  │  ├─ levenshtein.ts
│  │  ├─ spatialQuery.ts (location-based)
│  │  ├─ logger.ts
│  │  └─ errorHandler.ts
│  │
│  ├─ types/
│  │  ├─ index.ts
│  │  ├─ express.d.ts (extend Express Request)
│  │  ├─ entities.ts
│  │  └─ api.ts
│  │
│  ├─ constants/
│  │  ├─ permissions.ts
│  │  ├─ roles.ts
│  │  ├─ statuses.ts
│  │  └─ limits.ts
│  │
│  └─ __tests__/
│     ├─ unit/
│     ├─ integration/
│     └─ fixtures/
│
├─ migrations/
│  ├─ 001_create_users_table.sql
│  ├─ 002_create_reports_table.sql
│  ├─ 003_create_activity_logs_table.sql
│  ├─ 004_create_audit_trails_table.sql
│  ├─ 005_create_sync_metadata_table.sql
│  ├─ 006_create_conflict_records_table.sql
│  ├─ 007_create_duplicate_candidates_table.sql
│  ├─ 008_create_deduplication_requests_table.sql
│  └─ 009_create_indexes.sql
│
├─ seeds/
│  └─ dev-data.sql
│
├─ docker-compose.yml
├─ .env.example
├─ .env.local (development)
├─ package.json
├─ tsconfig.json
└─ jest.config.js
```

---

## 4. Database Schema

### 4.1 PostgreSQL Tables

#### users table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  role VARCHAR(50) NOT NULL CHECK (role IN ('field_worker', 'coordinator', 'admin')),
  is_active BOOLEAN DEFAULT true,
  device_verification_enabled BOOLEAN DEFAULT false,
  two_factor_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT email_lowercase CHECK (email = LOWER(email))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);
```

#### reports table
```sql
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  
  -- Location data
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  location_address VARCHAR(500),
  
  -- Priority and status
  priority VARCHAR(50) NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status VARCHAR(50) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'duplicate', 'invalid')),
  category VARCHAR(100),
  
  -- Versioning
  local_version_number INT DEFAULT 1,
  server_version_number INT DEFAULT 1,
  
  -- Ownership and tracking
  creator_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_device_id VARCHAR(255),
  created_network_status VARCHAR(50), -- 'online' or 'offline'
  
  -- Modifications
  last_modifier_id UUID REFERENCES users(id),
  modified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  modified_device_id VARCHAR(255),
  
  -- Soft delete
  is_deleted BOOLEAN DEFAULT false,
  deleted_by UUID REFERENCES users(id),
  deleted_at TIMESTAMP WITH TIME ZONE,
  deletion_reason TEXT,
  
  -- Resolution tracking
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT,
  
  -- Duplicate tracking
  duplicate_of_id UUID REFERENCES reports(id),
  
  -- Sync metadata
  pending_sync BOOLEAN DEFAULT false,
  conflict_flag BOOLEAN DEFAULT false,
  
  -- Duplicate warning acknowledgment
  duplicate_warning_acknowledged BOOLEAN DEFAULT false,
  
  CONSTRAINT title_length CHECK (length(title) >= 10 AND length(title) <= 200),
  CONSTRAINT description_length CHECK (length(description) >= 20 AND length(description) <= 2000)
);

CREATE INDEX idx_reports_creator_id ON reports(creator_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_created_at ON reports(created_at DESC);
CREATE INDEX idx_reports_location ON reports USING GIST (ll_to_earth(location_lat, location_lng));
CREATE INDEX idx_reports_is_deleted ON reports(is_deleted);
CREATE INDEX idx_reports_duplicate_of_id ON reports(duplicate_of_id);
CREATE INDEX idx_reports_conflict_flag ON reports(conflict_flag);
CREATE INDEX idx_reports_pending_sync ON reports(pending_sync);
```

#### activity_logs table
```sql
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  action_type VARCHAR(100) NOT NULL, -- 'create', 'update', 'delete', 'sync', 'duplicate_detection'
  
  user_id UUID NOT NULL REFERENCES users(id),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  device_id VARCHAR(255),
  
  -- Field changes
  field_modified VARCHAR(100),
  old_value TEXT,
  new_value TEXT,
  
  -- Sync-specific data
  sync_id VARCHAR(255),
  sync_duration_ms INT,
  operation_count INT,
  conflict_count INT,
  sync_status VARCHAR(50), -- 'success', 'partial', 'failed'
  
  -- Duplicate detection data
  detection_method VARCHAR(50), -- 'levenshtein', 'semantic'
  similarity_score NUMERIC(5, 2),
  candidate_reports TEXT[], -- array of UUIDs
  
  network_status VARCHAR(50), -- 'online', 'offline'
  
  CONSTRAINT action_type_valid CHECK (action_type IN ('create', 'update', 'delete', 'status_change', 'sync', 'duplicate_detection', 'conflict_resolution'))
);

CREATE INDEX idx_activity_logs_report_id ON activity_logs(report_id);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_action_type ON activity_logs(action_type);
CREATE INDEX idx_activity_logs_timestamp ON activity_logs(timestamp DESC);
CREATE INDEX idx_activity_logs_sync_id ON activity_logs(sync_id);
```

#### audit_trails table
```sql
CREATE TABLE audit_trails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  action_type VARCHAR(100) NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Immutable hash chain
  previous_hash VARCHAR(64),
  current_hash VARCHAR(64) NOT NULL, -- SHA-256
  
  entry_data JSONB NOT NULL, -- Full entry serialized
  
  tamper_detected BOOLEAN DEFAULT false,
  tamper_alert_sent_at TIMESTAMP WITH TIME ZONE,
  
  can_be_deleted_at TIMESTAMP WITH TIME ZONE, -- 7 days after creation
  deletion_requested_by UUID REFERENCES users(id),
  deletion_approved_by UUID REFERENCES users(id),
  deletion_reason TEXT,
  
  CONSTRAINT hash_length CHECK (length(current_hash) = 64)
);

CREATE INDEX idx_audit_trails_report_id ON audit_trails(report_id);
CREATE INDEX idx_audit_trails_user_id ON audit_trails(user_id);
CREATE INDEX idx_audit_trails_timestamp ON audit_trails(timestamp DESC);
CREATE INDEX idx_audit_trails_tamper_detected ON audit_trails(tamper_detected);
CREATE INDEX idx_audit_trails_action_type ON audit_trails(action_type);
```

#### sync_metadata table
```sql
CREATE TABLE sync_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL UNIQUE REFERENCES reports(id) ON DELETE CASCADE,
  
  local_version_number INT DEFAULT 1,
  server_version_number INT DEFAULT 1,
  common_ancestor_version INT, -- For three-way merge
  
  last_sync_at TIMESTAMP WITH TIME ZONE,
  last_sync_device_id VARCHAR(255),
  
  pending_sync BOOLEAN DEFAULT false,
  sync_attempt_count INT DEFAULT 0,
  
  next_retry_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_sync_metadata_report_id ON sync_metadata(report_id);
CREATE INDEX idx_sync_metadata_pending_sync ON sync_metadata(pending_sync);
CREATE INDEX idx_sync_metadata_last_sync_at ON sync_metadata(last_sync_at DESC);
```

#### conflict_records table
```sql
CREATE TABLE conflict_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  -- Versions involved in conflict
  local_version_number INT NOT NULL,
  server_version_number INT NOT NULL,
  
  -- Version snapshots (JSONB)
  local_version_data JSONB NOT NULL,
  server_version_data JSONB NOT NULL,
  ancestor_version_data JSONB,
  
  -- Resolution
  resolution_strategy VARCHAR(50), -- 'local_wins', 'server_wins', 'merged', 'manual_review'
  resolved_by UUID REFERENCES users(id),
  resolved_at TIMESTAMP WITH TIME ZONE,
  
  final_version_number INT,
  final_version_data JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'resolved', 'escalated'
  
  CONSTRAINT strategy_valid CHECK (resolution_strategy IN ('local_wins', 'server_wins', 'merged', 'manual_review'))
);

CREATE INDEX idx_conflict_records_report_id ON conflict_records(report_id);
CREATE INDEX idx_conflict_records_status ON conflict_records(status);
CREATE INDEX idx_conflict_records_created_at ON conflict_records(created_at DESC);
CREATE INDEX idx_conflict_records_resolved_at ON conflict_records(resolved_at);
```

#### duplicate_candidates table
```sql
CREATE TABLE duplicate_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  report_id_1 UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  report_id_2 UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  -- Similarity scoring
  levenshtein_score NUMERIC(5, 2),
  semantic_score NUMERIC(5, 2),
  combined_score NUMERIC(5, 2) NOT NULL,
  
  -- Detection details
  detection_method VARCHAR(50) NOT NULL, -- 'levenshtein', 'semantic', 'both'
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Review status
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'confirmed', 'rejected', 'consolidated'
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  
  -- Consolidation tracking
  primary_report_id UUID REFERENCES reports(id),
  consolidated_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT report_order CHECK (report_id_1 < report_id_2),
  CONSTRAINT score_range CHECK (combined_score >= 0 AND combined_score <= 100)
);

CREATE INDEX idx_duplicate_candidates_report_id_1 ON duplicate_candidates(report_id_1);
CREATE INDEX idx_duplicate_candidates_report_id_2 ON duplicate_candidates(report_id_2);
CREATE INDEX idx_duplicate_candidates_status ON duplicate_candidates(status);
CREATE INDEX idx_duplicate_candidates_combined_score ON duplicate_candidates(combined_score DESC);
CREATE INDEX idx_duplicate_candidates_detected_at ON duplicate_candidates(detected_at DESC);
```

#### deduplication_requests table
```sql
CREATE TABLE deduplication_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  primary_report_id UUID NOT NULL REFERENCES reports(id),
  secondary_report_ids UUID[] NOT NULL,
  
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'failed'
  
  merged_data JSONB, -- Final merged report data
  completed_at TIMESTAMP WITH TIME ZONE,
  
  error_message TEXT
);

CREATE INDEX idx_deduplication_requests_primary_report_id ON deduplication_requests(primary_report_id);
CREATE INDEX idx_deduplication_requests_status ON deduplication_requests(status);
CREATE INDEX idx_deduplication_requests_created_at ON deduplication_requests(created_at DESC);
```

#### sessions table
```sql
CREATE TABLE sessions (
  id VARCHAR(255) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  device_id VARCHAR(255) NOT NULL,
  device_info JSONB, -- OS, browser, model info
  
  refresh_token_hash VARCHAR(64),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  last_activity_at TIMESTAMP WITH TIME ZONE,
  
  ip_address INET,
  user_agent TEXT
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_sessions_device_id ON sessions(device_id);
```

### 4.2 Database Indexing Strategy

**Query Performance Targets:**
- Single report retrieval: < 50ms
- List reports with filters: < 500ms
- Activity log queries: < 300ms
- Duplicate candidate listing: < 1000ms
- Audit trail queries: < 800ms

**Key Indexes:**
```sql
-- Composite indexes for common queries
CREATE INDEX idx_reports_creator_status_created 
  ON reports(creator_id, status, created_at DESC);

CREATE INDEX idx_activity_logs_report_timestamp 
  ON activity_logs(report_id, timestamp DESC);

CREATE INDEX idx_audit_trails_report_hash_chain 
  ON audit_trails(report_id, current_hash);

CREATE INDEX idx_duplicate_candidates_scores 
  ON duplicate_candidates(combined_score DESC, status, detected_at DESC);

-- Geographic index for location-based queries
CREATE INDEX idx_reports_geo_status 
  ON reports USING GIST (ll_to_earth(location_lat, location_lng)) 
  WHERE is_deleted = false AND status != 'duplicate';
```

---

## 5. API Contract

### 5.1 Authentication Endpoints

#### POST /api/v1/auth/login
```json
Request:
{
  "email": "worker@example.com",
  "password": "SecurePassword123!"
}

Response (200 OK):
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "worker@example.com",
    "role": "field_worker",
    "firstName": "John",
    "lastName": "Doe"
  },
  "expiresIn": 28800
}

Errors:
401 Unauthorized - Invalid credentials
429 Too Many Requests - Rate limit exceeded
400 Bad Request - Validation failed
```

#### POST /api/v1/auth/logout
```json
Request:
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

Response (200 OK):
{
  "message": "Logged out successfully"
}
```

#### POST /api/v1/auth/refresh
```json
Request:
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

Response (200 OK):
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 28800
}

Errors:
401 Unauthorized - Invalid or expired refresh token
```

#### POST /api/v1/auth/reset-password
```json
Request:
{
  "email": "worker@example.com"
}

Response (200 OK):
{
  "message": "Password reset email sent"
}

Request (with token):
{
  "token": "one-time-reset-token",
  "newPassword": "NewSecurePassword123!",
  "confirmPassword": "NewSecurePassword123!"
}

Response (200 OK):
{
  "message": "Password reset successfully"
}
```

### 5.2 Report Endpoints

#### POST /api/v1/reports
```json
Request:
{
  "title": "Water pipe burst in Field A",
  "description": "Large water pipe burst discovered near irrigation system in field A. Approximately 2 inches in diameter.",
  "location": {
    "lat": 40.7128,
    "lng": -74.0060,
    "address": "123 Main St, Springfield, IL"
  },
  "priority": "high",
  "category": "infrastructure",
  "createdNetworkStatus": "offline"
}

Response (201 Created):
{
  "id": "report-uuid",
  "title": "Water pipe burst in Field A",
  "description": "Large water pipe burst discovered...",
  "location": {
    "lat": 40.7128,
    "lng": -74.0060,
    "address": "123 Main St, Springfield, IL"
  },
  "priority": "high",
  "status": "open",
  "category": "infrastructure",
  "creatorId": "user-uuid",
  "createdAt": "2024-01-15T10:30:00Z",
  "serverVersionNumber": 1,
  "localVersionNumber": 1,
  "pendingSync": false
}

Error Cases:
- 400: Validation failed (title/description length, invalid priority, etc.)
- 409: Conflict with existing report (auto-detected duplicate)
- 503: Offline sync queue full
```

#### GET /api/v1/reports
```json
Request Query Parameters:
?status=open&priority=high&createdAfter=2024-01-01&limit=20&offset=0&search=water

Response (200 OK):
{
  "reports": [
    {
      "id": "report-uuid",
      "title": "Water pipe burst in Field A",
      "description": "...",
      "priority": "high",
      "status": "open",
      "creatorId": "user-uuid",
      "createdAt": "2024-01-15T10:30:00Z",
      "location": {...},
      "serverVersionNumber": 1
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

#### GET /api/v1/reports/:id
```json
Response (200 OK):
{
  "id": "report-uuid",
  "title": "Water pipe burst in Field A",
  "description": "...",
  "priority": "high",
  "status": "open",
  "creatorId": "user-uuid",
  "lastModifierId": "user-uuid-2",
  "createdAt": "2024-01-15T10:30:00Z",
  "modifiedAt": "2024-01-15T14:45:00Z",
  "location": {...},
  "serverVersionNumber": 2,
  "localVersionNumber": 1,
  "conflictFlag": false,
  "pendingSync": false,
  "activityLog": [
    {
      "actionType": "create",
      "userId": "user-uuid",
      "timestamp": "2024-01-15T10:30:00Z",
      "details": {...}
    }
  ]
}
```

#### PUT /api/v1/reports/:id
```json
Request:
{
  "title": "Water pipe burst in Field A (URGENT)",
  "description": "Updated description with more details",
  "priority": "critical",
  "status": "in_progress",
  "localVersionNumber": 1,
  "serverVersionNumber": 1,
  "modifiedNetworkStatus": "online"
}

Response (200 OK):
{
  "id": "report-uuid",
  "title": "Water pipe burst in Field A (URGENT)",
  "description": "Updated description with more details",
  "priority": "critical",
  "status": "in_progress",
  "serverVersionNumber": 2,
  "conflictFlag": false
}

Errors:
- 409 Conflict: Version mismatch (conflict resolution needed)
- 403 Forbidden: Permission denied (not creator or coordinator)
- 423 Locked: Report is locked due to unresolved conflict
```

#### DELETE /api/v1/reports/:id
```json
Request:
{
  "reason": "Duplicate of report-uuid-2"
}

Response (200 OK):
{
  "id": "report-uuid",
  "isDeleted": true,
  "deletedAt": "2024-01-15T15:00:00Z",
  "deletionReason": "Duplicate of report-uuid-2"
}
```

#### POST /api/v1/reports/:id/restore
```json
Request:
{
  "reason": "Data entry error"
}

Response (200 OK):
{
  "id": "report-uuid",
  "isDeleted": false,
  "restoredAt": "2024-01-15T15:05:00Z"
}

Errors:
- 403 Forbidden: Deletion older than 30 days
```

### 5.3 Synchronization Endpoints

#### POST /api/v1/sync
```json
Request:
{
  "clientTimestamp": "2024-01-15T10:30:00Z",
  "operations": [
    {
      "operationType": "create",
      "reportId": "temp-uuid-1",
      "data": {
        "title": "New report",
        "description": "..."
      }
    },
    {
      "operationType": "update",
      "reportId": "report-uuid-2",
      "localVersionNumber": 1,
      "serverVersionNumber": 1,
      "data": {
        "title": "Updated title"
      }
    }
  ],
  "deviceId": "device-uuid",
  "networkStatus": "online"
}

Response (200 OK):
{
  "syncId": "sync-uuid",
  "timestamp": "2024-01-15T10:30:30Z",
  "operations": [
    {
      "operationId": "op-uuid-1",
      "operationType": "create",
      "status": "success",
      "serverId": "report-uuid-1",
      "serverVersionNumber": 1
    },
    {
      "operationId": "op-uuid-2",
      "operationType": "update",
      "status": "conflict",
      "conflictId": "conflict-uuid",
      "serverVersion": {
        "title": "Title from another user",
        "description": "..."
      }
    }
  ],
  "conflictCount": 1,
  "successCount": 1,
  "failureCount": 0,
  "serverState": {
    "reports": [
      {
        "id": "report-uuid",
        "serverVersionNumber": 2,
        "lastModifiedAt": "2024-01-15T10:30:00Z"
      }
    ]
  }
}

Errors:
- 207 Multi-Status: Partial success with conflicts
- 400: Malformed request
- 429: Rate limit exceeded
```

#### POST /api/v1/sync/conflict-resolution
```json
Request:
{
  "conflictId": "conflict-uuid",
  "resolution": "local_wins",
  "mergedData": {
    "title": "Merged title",
    "description": "Merged description"
  }
}

Response (200 OK):
{
  "conflictId": "conflict-uuid",
  "status": "resolved",
  "resolvedAt": "2024-01-15T10:35:00Z",
  "finalVersion": {
    "id": "report-uuid",
    "title": "Merged title",
    "serverVersionNumber": 3
  }
}
```

### 5.4 Duplicate Detection Endpoints

#### GET /api/v1/duplicates
```json
Request Query Parameters:
?status=pending&limit=20&offset=0&sortBy=score

Response (200 OK):
{
  "candidates": [
    {
      "id": "duplicate-candidate-uuid",
      "reportId1": "report-uuid-1",
      "reportId2": "report-uuid-2",
      "levenshteinScore": 92,
      "semanticScore": 88,
      "combinedScore": 90,
      "detectionMethod": "both",
      "detectedAt": "2024-01-15T10:30:00Z",
      "status": "pending",
      "report1": {
        "id": "report-uuid-1",
        "title": "Water pipe burst",
        "createdAt": "2024-01-15T09:00:00Z"
      },
      "report2": {
        "id": "report-uuid-2",
        "title": "Water line ruptured",
        "createdAt": "2024-01-15T09:30:00Z"
      }
    }
  ],
  "pagination": {
    "total": 25,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

#### POST /api/v1/duplicates/:id/confirm
```json
Request:
{
  "primaryReportId": "report-uuid-1",
  "consolidate": true
}

Response (200 OK):
{
  "id": "duplicate-candidate-uuid",
  "status": "confirmed",
  "reviewedAt": "2024-01-15T10:40:00Z",
  "consolidatedAt": "2024-01-15T10:40:00Z",
  "primaryReportId": "report-uuid-1"
}
```

#### POST /api/v1/duplicates/:id/reject
```json
Request:
{
  "reason": "These are different issues in different locations"
}

Response (200 OK):
{
  "id": "duplicate-candidate-uuid",
  "status": "rejected",
  "reviewedAt": "2024-01-15T10:40:00Z"
}
```

### 5.5 Activity and Audit Endpoints

#### GET /api/v1/reports/:id/activity
```json
Request Query Parameters:
?actionType=update&limit=50&offset=0

Response (200 OK):
{
  "logs": [
    {
      "id": "activity-uuid",
      "actionType": "update",
      "userId": "user-uuid",
      "timestamp": "2024-01-15T14:45:00Z",
      "fieldModified": "status",
      "oldValue": "open",
      "newValue": "in_progress",
      "deviceId": "device-uuid",
      "networkStatus": "online"
    }
  ],
  "pagination": {
    "total": 12,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

#### GET /api/v1/admin/audit-trails
```json
Request Query Parameters:
?reportId=report-uuid&userId=user-uuid&actionType=update&startDate=2024-01-01&endDate=2024-01-31&limit=100

Response (200 OK):
{
  "auditTrails": [
    {
      "id": "audit-uuid",
      "reportId": "report-uuid",
      "actionType": "update",
      "userId": "user-uuid",
      "timestamp": "2024-01-15T14:45:00Z",
      "previousHash": "abc123def456...",
      "currentHash": "def456ghi789...",
      "tamperDetected": false,
      "entryData": {...}
    }
  ],
  "integrityVerified": true,
  "pagination": {
    "total": 250,
    "limit": 100,
    "offset": 0,
    "hasMore": true
  }
}
```

---

## Error Handling

### Client-Side Error Handling

**Input Validation Errors:**
- Display field-level error messages inline on forms
- Show validation summary before submission
- Prevent submission with invalid data
- Use clear, user-friendly error messages

**Synchronization Errors:**
- Failed operations added to retry queue with exponential backoff
- User notified of failed sync with retry options
- Conflict resolution dialog for merge conflicts
- Clear indication when manual review is required

**Network Errors:**
- Graceful degradation when offline
- Automatic retry on reconnection
- Queue management with 500-operation limit
- Storage quota warnings for Dexie overflow

**Authentication Errors:**
- Redirect to login on 401 responses
- Token refresh on 403 with expired token
- New device verification flow
- Session timeout warnings

### Server-Side Error Handling

**Validation Errors (400):**
```json
{
  "error": "Validation failed",
  "details": [
    { "field": "title", "message": "Title must be 10-200 characters" },
    { "field": "priority", "message": "Invalid priority value" }
  ]
}
```

**Authorization Errors (403):**
```json
{
  "error": "Forbidden",
  "message": "You do not have permission to perform this action"
}
```

**Conflict Errors (409):**
```json
{
  "error": "Conflict",
  "conflictId": "conflict-uuid",
  "conflictType": "version_mismatch",
  "message": "Report has been modified by another user",
  "serverVersion": {...},
  "localVersion": {...}
}
```

**Rate Limit Errors (429):**
```json
{
  "error": "Too Many Requests",
  "retryAfter": 60,
  "message": "Please try again in 60 seconds"
}
```

**Server Errors (500):**
```json
{
  "error": "Internal Server Error",
  "requestId": "req-uuid-for-logging",
  "message": "An unexpected error occurred"
}
```

### Error Recovery Strategies

| Error Type | Strategy |
|-----------|----------|
| Network offline | Queue for later sync |
| Sync failure | Exponential backoff retry |
| Conflict detected | Present resolution options |
| Auth token expired | Refresh token silently |
| Session timeout | Redirect to login |
| Storage quota exceeded | Trigger LRU cleanup |
| Duplicate warning | Show suggestions, let user proceed |
| Tamper detected in audit | Log alert, prevent modification |

---

## 6. Offline Synchronization Strategy

### 6.1 Three-Way Merge Algorithm

```typescript
// Core merge logic
class ThreeWayMergeAlgorithm {
  merge(
    local: Report,
    server: Report,
    ancestor: Report
  ): Report {
    const result = { ...ancestor };
    
    // Merge each field independently
    const fields = ['title', 'description', 'priority', 'status', 'category'];
    
    for (const field of fields) {
      const ancestorValue = ancestor[field];
      const localValue = local[field];
      const serverValue = server[field];
      
      // No conflict if either side didn't change
      if (localValue === ancestorValue) {
        result[field] = serverValue;
      } else if (serverValue === ancestorValue) {
        result[field] = localValue;
      } else if (localValue === serverValue) {
        result[field] = localValue;
      } else {
        // Conflict: both sides changed field differently
        return null; // Signal conflict
      }
    }
    
    return result;
  }
  
  resolveConflict(
    reportId: string,
    localVersion: Report,
    serverVersion: Report,
    modifierRole: 'field_worker' | 'coordinator',
    serverModifierRole: 'field_worker' | 'coordinator'
  ): Report {
    // Priority: Field_Worker vs Coordinator
    if (modifierRole === 'field_worker' && serverModifierRole === 'coordinator') {
      return localVersion; // Local wins
    } else if (modifierRole === 'coordinator' && serverModifierRole === 'field_worker') {
      return serverVersion; // Server wins
    }
    
    // Last-write-wins for same role conflicts
    if (localVersion.modifiedAt > serverVersion.modifiedAt) {
      return localVersion;
    } else {
      return serverVersion;
    }
  }
}
```

### 6.2 Conflict Detection and Recording

```typescript
interface ConflictRecord {
  id: string;
  reportId: string;
  localVersionNumber: number;
  serverVersionNumber: number;
  localVersionData: Report;
  serverVersionData: Report;
  ancestorVersionData?: Report;
  detectedAt: Date;
  resolutionStrategy?: 'local_wins' | 'server_wins' | 'merged' | 'manual_review';
  resolvedAt?: Date;
  status: 'pending' | 'resolved' | 'escalated';
}
```

### 6.3 Retry Queue with Exponential Backoff

```typescript
interface QueuedOperation {
  id: string;
  operationType: 'create' | 'update' | 'delete';
  reportId: string;
  reportData: Partial<Report>;
  attemptCount: number;
  lastAttemptAt: Date;
  nextRetryAt: Date;
  error?: string;
  createdAt: Date;
}

// Exponential backoff formula
function calculateNextRetryTime(attemptCount: number): Date {
  const baseInterval = 1000; // 1 second
  const maxInterval = 32000; // 32 seconds
  const interval = Math.min(
    baseInterval * Math.pow(2, attemptCount - 1),
    maxInterval
  );
  return new Date(Date.now() + interval);
}

// Retry behavior:
// Attempt 1: immediate -> fail
// Attempt 2: 1s -> fail
// Attempt 3: 2s -> fail
// Attempt 4: 4s -> fail
// Attempt 5: 8s -> fail
// Max attempts: 5 over ~15s, then escalate to Coordinator
```

### 6.4 Synchronization Flow

```
┌─────────────────────────────────────────────────────────┐
│ Network Status Change Detected                          │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
         ┌───────────────────────┐
         │ Online? YES           │
         └───────────┬───────────┘
                     │
                     ▼
         ┌────────────────────────────┐
         │ Get queued operations      │
         │ from DexieService          │
         └────────────┬───────────────┘
                      │
                      ▼
         ┌────────────────────────────┐
         │ Batch operations (max 100) │
         └────────────┬───────────────┘
                      │
                      ▼
         ┌────────────────────────────┐
         │ POST /api/v1/sync          │
         │ with all operations        │
         └────────────┬───────────────┘
                      │
           ┌──────────┴──────────┐
           │                     │
           ▼                     ▼
    ┌────────────┐      ┌────────────────┐
    │ Success    │      │ Conflict or    │
    │ (200 OK)   │      │ Partial (207)  │
    └─────┬──────┘      └────────┬───────┘
          │                      │
          ▼                      ▼
    ┌────────────┐      ┌────────────────────┐
    │ Update     │      │ ConflictResolution │
    │ local DB   │      │ subsystem          │
    │ Clear queue│      │ Present to user    │
    │ Notify UI  │      │ or apply strategy  │
    └────────────┘      └────────┬───────────┘
                                 │
                                 ▼
                        ┌────────────────────┐
                        │ User resolves or   │
                        │ strategy auto-     │
                        │ resolves conflict  │
                        └────────────┬───────┘
                                     │
                                     ▼
                            ┌────────────────┐
                            │ Retry sync     │
                            │ with resolved  │
                            │ version        │
                            └────────────────┘
```

---

## 7. Duplicate Detection Architecture

### 7.1 Levenshtein Distance Algorithm

```typescript
class DuplicateDetectionService {
  calculateLevenshteinDistance(str1: string, str2: string): number {
    const len1 = str1.length;
    const len2 = str2.length;
    const matrix: number[][] = Array(len1 + 1)
      .fill(null)
      .map(() => Array(len2 + 1).fill(0));

    for (let i = 0; i <= len1; i++) matrix[i][0] = i;
    for (let j = 0; j <= len2; j++) matrix[0][j] = j;

    for (let i = 1; i <= len1; i++) {
      for (let j = 1; j <= len2; j++) {
        const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }

    const distance = matrix[len1][len2];
    const maxLen = Math.max(len1, len2);
    const similarity = ((maxLen - distance) / maxLen) * 100;
    return Math.round(similarity);
  }

  findSimilarReports(
    newReport: Report,
    threshold: number = 85
  ): DuplicateCandidate[] {
    const candidates: DuplicateCandidate[] = [];
    
    // Search within 30 days and 5km radius
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const nearbyReports = this.findNearbyReports(
      newReport.location,
      5 // km
    ).filter(r => r.createdAt > thirtyDaysAgo);

    for (const report of nearbyReports) {
      const titleScore = this.calculateLevenshteinDistance(
        newReport.title.toLowerCase(),
        report.title.toLowerCase()
      );

      const descriptionScore = this.calculateLevenshteinDistance(
        newReport.description.toLowerCase().substring(0, 200),
        report.description.toLowerCase().substring(0, 200)
      );

      const avgScore = (titleScore + descriptionScore) / 2;

      if (avgScore >= threshold) {
        candidates.push({
          reportId1: newReport.id,
          reportId2: report.id,
          levenshteinScore: avgScore,
          combinedScore: avgScore,
          detectionMethod: 'levenshtein',
        });
      }
    }

    return candidates.sort((a, b) => b.combinedScore - a.combinedScore);
  }
}
```

### 7.2 Semantic Analysis (NLP-based)

```typescript
// Simplified semantic analysis using keyword extraction
class SemanticAnalysisService {
  async analyzeReports(
    report1: Report,
    report2: Report
  ): Promise<number> {
    const keywords1 = this.extractKeywords(
      report1.title + ' ' + report1.description
    );
    const keywords2 = this.extractKeywords(
      report2.title + ' ' + report2.description
    );

    // Calculate Jaccard similarity
    const intersection = keywords1.filter(k => keywords2.includes(k)).length;
    const union = new Set([...keywords1, ...keywords2]).size;

    return (intersection / union) * 100;
  }

  private extractKeywords(text: string): string[] {
    // Simple tokenization and filtering
    const stopwords = [
      'the', 'a', 'an', 'and', 'or', 'is', 'are', 'in', 'at', 'to', 'of',
      'this', 'that', 'with', 'from', 'by', 'for', 'on', 'as', 'was'
    ];

    return text
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 3 && !stopwords.includes(word))
      .slice(0, 20); // Top 20 keywords
  }
}
```

### 7.3 Background Duplicate Scanning Job

```typescript
class DuplicateDetectionJob {
  async run(): Promise<void> {
    // Runs every 5 minutes
    const recentReports = await this.getReportsSyncedInLastHour();

    for (const report of recentReports) {
      const candidates = await this.findDuplicateCandidates(report);

      for (const candidate of candidates) {
        // Check if this pair already exists
        const existing = await this.duplicateCandidateRepo.findPair(
          candidate.reportId1,
          candidate.reportId2
        );

        if (!existing && candidate.combinedScore >= 80) {
          await this.duplicateCandidateRepo.create(candidate);
          
          // Notify Coordinators
          await this.notificationService.notifyCoordinators(
            `New duplicate candidate detected: ${candidate.combinedScore}% match`
          );
        }
      }
    }
  }

  private async findDuplicateCandidates(
    report: Report
  ): Promise<DuplicateCandidate[]> {
    const levenshteinCandidates = await this.levenshteinDetection(report);
    const semanticCandidates = await this.semanticAnalysis(report);

    // Merge results
    const candidateMap = new Map<string, DuplicateCandidate>();

    for (const candidate of [...levenshteinCandidates, ...semanticCandidates]) {
      const key = `${Math.min(candidate.reportId1, candidate.reportId2)}-${Math.max(candidate.reportId1, candidate.reportId2)}`;
      const existing = candidateMap.get(key);

      if (existing) {
        // Combine scores
        existing.levenshteinScore = candidate.levenshteinScore || existing.levenshteinScore;
        existing.semanticScore = candidate.semanticScore || existing.semanticScore;
        existing.combinedScore = (
          (existing.levenshteinScore || 0) + (existing.semanticScore || 0)
        ) / 2;
        existing.detectionMethod = 'both';
      } else {
        candidateMap.set(key, candidate);
      }
    }

    return Array.from(candidateMap.values());
  }
}
```

---

## 8. Security & Authentication

### 8.1 JWT Token Structure

```typescript
interface JWTPayload {
  // Standard claims
  iss: 'offline-field-tracker'; // issuer
  sub: string; // user ID
  aud: 'offline-field-tracker'; // audience
  exp: number; // expiration (8 hours = 28800s)
  iat: number; // issued at
  nbf: number; // not before

  // Custom claims
  email: string;
  role: 'field_worker' | 'coordinator' | 'admin';
  permissions: string[];
  deviceId: string;
  sessionId: string;
}

// Token generation
const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
  algorithm: 'HS256',
  expiresIn: '8h'
});

const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
  algorithm: 'HS256',
  expiresIn: '30d'
});
```

### 8.2 Role-Based Access Control (RBAC)

```typescript
interface Permission {
  action: string; // 'create', 'read', 'update', 'delete'
  resource: string; // 'report', 'user', 'audit_trail'
}

const ROLE_PERMISSIONS = {
  field_worker: [
    { action: 'create', resource: 'report' },
    { action: 'read', resource: 'own_report' },
    { action: 'update', resource: 'own_report' },
    { action: 'read', resource: 'activity_log' },
  ],
  coordinator: [
    { action: 'create', resource: 'report' },
    { action: 'read', resource: 'all_reports' },
    { action: 'update', resource: 'all_reports' },
    { action: 'delete', resource: 'all_reports' },
    { action: 'manage', resource: 'duplicates' },
    { action: 'read', resource: 'activity_log' },
  ],
  admin: [
    { action: '*', resource: '*' },
  ]
};

// Middleware
function checkPermission(action: string, resource: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    const permissions = ROLE_PERMISSIONS[user.role];

    const allowed = permissions.some(p =>
      (p.action === '*' || p.action === action) &&
      (p.resource === '*' || p.resource === resource)
    );

    if (!allowed) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    next();
  };
}
```

### 8.3 Password Hashing and Storage

```typescript
import * as crypto from 'crypto';

class PasswordService {
  async hashPassword(password: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const salt = crypto.randomBytes(32);
      const iterations = 100000;
      const keylen = 64;
      const digest = 'sha256';

      crypto.pbkdf2(password, salt, iterations, keylen, digest, (err, derivedKey) => {
        if (err) reject(err);

        // Format: iterations$salt$hash
        const hash = `${iterations}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
        resolve(hash);
      });
    });
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    const [iterations, salt, storedHash] = hash.split('$');
    
    return new Promise((resolve, reject) => {
      crypto.pbkdf2(
        password,
        Buffer.from(salt, 'hex'),
        parseInt(iterations),
        64,
        'sha256',
        (err, derivedKey) => {
          if (err) reject(err);

          const computedHash = derivedKey.toString('hex');
          // Constant-time comparison to prevent timing attacks
          resolve(crypto.timingSafeEqual(
            Buffer.from(storedHash),
            Buffer.from(computedHash)
          ));
        }
      );
    });
  }
}
```

### 8.4 Input Validation and Sanitization

```typescript
class InputValidator {
  validateReport(data: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.title || data.title.length < 10 || data.title.length > 200) {
      errors.push('Title must be 10-200 characters');
    }

    if (!data.description || data.description.length < 20 || data.description.length > 2000) {
      errors.push('Description must be 20-2000 characters');
    }

    if (!['low', 'medium', 'high', 'critical'].includes(data.priority)) {
      errors.push('Invalid priority');
    }

    if (data.location) {
      if (!Number.isFinite(data.location.lat) || 
          Math.abs(data.location.lat) > 90) {
        errors.push('Invalid latitude');
      }
      if (!Number.isFinite(data.location.lng) || 
          Math.abs(data.location.lng) > 180) {
        errors.push('Invalid longitude');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  sanitizeInput(input: string): string {
    // Remove dangerous characters
    return input
      .replace(/[<>\"']/g, '')
      .trim()
      .substring(0, 2000);
  }
}
```

---

## 9. Performance Considerations

### 9.1 Database Indexing Strategy

**Indexes to Create:**
```sql
-- Report lookup by ID, status, and timestamp
CREATE INDEX idx_reports_composite_lookup 
  ON reports(creator_id, status, created_at DESC);

-- Activity log queries
CREATE INDEX idx_activity_composite 
  ON activity_logs(report_id, action_type, timestamp DESC);

-- Audit trail verification
CREATE INDEX idx_audit_composite 
  ON audit_trails(report_id, action_type, current_hash);

-- Duplicate candidate searching
CREATE INDEX idx_duplicates_scores 
  ON duplicate_candidates(combined_score DESC, status, detected_at DESC);

-- Sync operations
CREATE INDEX idx_sync_metadata_pending 
  ON sync_metadata(pending_sync, next_retry_at);

-- Geographic queries
CREATE INDEX idx_reports_geo 
  ON reports USING GIST (ll_to_earth(location_lat, location_lng));
```

### 9.2 Caching Strategy

**Client-Side Caching:**
- App Shell: Cached HTML/CSS/JS shell on first load, updated on subsequent loads
- IndexedDB: 50MB offline storage with LRU eviction
- In-Memory: Zustand stores with 24-hour token expiration

**Server-Side Caching (Optional Redis):**
```typescript
// Cache user permissions (24-hour TTL)
const permissionsCacheKey = `permissions:${userId}`;
const cached = await redis.get(permissionsCacheKey);

if (!cached) {
  const permissions = await userService.getPermissions(userId);
  await redis.setex(permissionsCacheKey, 86400, JSON.stringify(permissions));
}

// Cache duplicate detection thresholds (12-hour TTL)
const thresholdsCacheKey = 'duplicate_thresholds';

// Cache report list for coordinators (5-minute TTL)
const reportListKey = `reports:${coordinatorId}:${statusFilter}`;
```

### 9.3 Frontend Lazy Loading and Code Splitting

```typescript
// React Lazy Loading
import { lazy, Suspense } from 'react';

const ReportDetailPage = lazy(() => import('./pages/ReportDetailPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const DuplicateReviewPage = lazy(() => import('./pages/DuplicateReviewPage'));

// Routes with code splitting
<Routes>
  <Route path="/reports" element={<ReportListPage />} />
  <Route 
    path="/reports/:id" 
    element={
      <Suspense fallback={<LoadingSpinner />}>
        <ReportDetailPage />
      </Suspense>
    } 
  />
  <Route 
    path="/admin" 
    element={
      <Suspense fallback={<LoadingSpinner />}>
        <AdminDashboard />
      </Suspense>
    } 
  />
</Routes>
```

### 9.4 Query Optimization

```typescript
// N+1 query prevention with eager loading
const reports = await reportRepo
  .find({ status: 'open' })
  .populate('creator', 'id email firstName lastName')
  .populate('lastModifier', 'id email firstName lastName')
  .limit(20)
  .sort({ createdAt: -1 });

// Batch queries for activity logs
const activityLogs = await activityLogRepo
  .find({ reportId: { $in: reportIds } })
  .sort({ timestamp: -1 })
  .limit(5);

// Pagination to avoid loading all records
const page = req.query.page || 1;
const limit = 20;
const offset = (page - 1) * limit;

const [reports, total] = await Promise.all([
  reportRepo.find({ status: 'open' }).limit(limit).offset(offset),
  reportRepo.count({ status: 'open' })
]);
```

---

## Testing Strategy

### Unit Testing

**Frontend Unit Tests (Jest + React Testing Library):**
- Component rendering and state updates
- Hook logic (useAuth, useReports, useDexie, useSync)
- Service methods (DexieService, APIClient, SyncService)
- Utility functions (validators, formatters, encryption)
- Store updates (Zustand slices)

**Backend Unit Tests (Jest):**
- Service methods (business logic)
- Validators and sanitizers
- Utility functions
- Conflict resolution algorithms
- Hash chain verification
- Password hashing and verification

### Integration Testing

**Frontend Integration Tests:**
- Report creation flow (offline → online → sync)
- Conflict detection and resolution flow
- Duplicate detection and consolidation
- Sync queue management and retry
- Authentication and permission checks
- Activity log creation and querying

**Backend Integration Tests:**
- API endpoint testing with Supertest
- Database transaction handling
- Conflict resolution scenarios
- Three-way merge algorithm
- Duplicate detection accuracy
- Audit trail integrity verification

### End-to-End Testing

**E2E Test Scenarios:**
- Field worker creates report offline → sync → coordinator reviews
- Multiple users modify same report → conflict resolution
- Duplicate reports detected → consolidation
- Network outages and reconnection
- Storage quota exceeded → cleanup
- Password reset flow
- Role-based access control enforcement

### Property-Based Testing

**Core Properties to Test:**
1. Offline data persistence round-trip
2. Three-way merge correctness
3. Version number synchronization
4. Hash chain immutability
5. Levenshtein distance bounds
6. Duplicate consolidation preservation
7. Role-based conflict resolution priority
8. Exponential backoff timing
9. RBAC permission enforcement
10. Password hashing security

### Performance Testing

**Load Testing:**
- 100 concurrent users creating/syncing reports
- Duplicate detection on 10,000+ reports
- Query response times (target: < 500ms)
- Offline storage with 50MB limit
- Sync queue processing with 100-operation batches

**Stress Testing:**
- Rapid sync operations with network fluctuation
- High conflict scenarios
- Storage quota exhaustion
- Audit trail growth over 6 months
- Hash chain verification with large chains

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Offline Report Creation Preserves Data

*For any* valid report created while offline with all required fields, synchronizing to the server and querying the report should return the same data as was submitted.

**Validates: Requirements 1.1.4, 2.1.1, 2.1.4**

### Property 2: Three-Way Merge Conflict Detection

*For any* report with conflicting local and server modifications, the synchronization system should detect the conflict, create a ConflictRecord, and prevent the report from being edited until resolution.

**Validates: Requirements 2.2.2, 2.2.4, 2.3.1**

### Property 3: Field Worker Priority in Conflict Resolution

*For any* conflict where a field worker modified the local version and a coordinator modified the server version, applying the conflict resolution strategy should result in the field worker version being retained.

**Validates: Requirements 2.3.1**

### Property 4: Exponential Backoff Retry Mechanism

*For any* failed synchronization operation with attempt_count ≤ 5, the next retry should be scheduled at a time that equals min(1s × 2^(attempt_count-1), 32s) in the future.

**Validates: Requirements 2.4.2, 2.4.3**

### Property 5: Levenshtein Distance Bounds Duplicate Detection

*For any* two reports where Levenshtein_Distance >= 85%, the system should display them as similar report suggestions to the user during report creation.

**Validates: Requirements 3.1.2, 3.1.3**

### Property 6: Duplicate Consolidation Preserves History

*For any* pair of reports confirmed as duplicates and consolidated, all activity log entries from both reports should be retained and linked to the primary report with original timestamps and creators preserved.

**Validates: Requirements 3.3.2, 3.3.3**

### Property 7: Audit Trail Hash Chain Immutability

*For any* sequence of audit trail entries, verifying the hash chain should confirm that no entries have been modified or reordered since creation, or the system should detect and flag tampering.

**Validates: Requirements 4.2.1, 4.2.3, 4.3.2**

### Property 8: Role-Based Access Control Enforcement

*For any* field worker attempting to delete a report they did not create, the system should deny the operation and log the unauthorized attempt in the audit trail.

**Validates: Requirements 5.1.2, 5.2.2, 5.2.4**

### Property 9: Version Number Synchronization

*For any* successfully synchronized report, the client's local_version_number and server_version_number should match after synchronization completes, and the report should no longer have pending_sync flag set.

**Validates: Requirements 2.2.5, 2.1.3, 2.1.6**

### Property 10: Password Hashing Security

*For any* user password, hashing with PBKDF2 (100,000 iterations) and verifying should accept the correct password and reject any incorrect password with constant-time comparison.

**Validates: Requirements 6.1.2, 6.4.1, 6.4.6**

---

## Data Flow Diagrams

### Report Creation Flow (Online and Offline)

```
┌─── FIELD WORKER DEVICE ───┐
│                            │
│  ┌────────────────────┐   │
│  │ User fills form    │   │
│  │ Title, Description │   │
│  │ Location, Priority │   │
│  └──────────┬─────────┘   │
│             │              │
│    ┌────────▼────────┐    │
│    │ Validate inputs │    │
│    │ Check limits    │    │
│    └────────┬────────┘    │
│             │              │
│      ┌──────▼──────┐       │
│      │ Online?     │       │
│      └──┬─────┬────┘       │
│         │YES  │NO          │
│         │     │            │
│    ┌────▼─┐  │   ┌─────────▼──────┐
│    │ POST │  │   │ Store in       │
│    │ /api │  │   │ Dexie with     │
│    │ v1/ │  │   │ temp UUID      │
│    │rep. │  │   │ Set            │
│    │     │  │   │ pending_sync=1 │
│    └──┬──┘  │   └────────┬────────┘
│       │     │            │
│  ┌────▼──┐  │   ┌────────▼──────┐
│  │Server │  │   │ Update Zustand│
│  │version│  │   │ Report Store  │
│  │200 OK │  │   │ Show success  │
│  └──┬────┘  │   └────────┬──────┘
│     │       │            │
│  ┌──▼────────┴────────┐  │
│  │ Update Dexie       │  │
│  │ Set server         │  │
│  │ version = 1        │  │
│  │ Clear pending_sync │  │
│  │ Update Store       │  │
│  │ Show success toast │  │
│  └───────────────────┘   │
└────────────────────────────┘
```

---

## Synchronization Flow with Conflict Resolution

```
┌──────────────────────────────────────────────────┐
│ NETWORK COMES ONLINE                             │
└────────────┬─────────────────────────────────────┘
             │
      ┌──────▼──────┐
      │ Query Dexie │
      │ Queued ops  │
      └──────┬──────┘
             │
      ┌──────▼──────────────┐
      │ Batch up to 100 ops │
      └──────┬───────────────┘
             │
      ┌──────▼─────────────────────┐
      │ POST /api/v1/sync          │
      │ with operations + versions │
      └──────┬─────────────────────┘
             │
      ┌──────▼─────────────────┐
      │ Server receives        │
      │ batch request          │
      └──────┬─────────────────┘
             │
      ┌──────▼──────────────────────────┐
      │ For each operation:              │
      │ - Detect version mismatch        │
      │ - Run three-way merge            │
      │ - Check conflicts                │
      └──────┬───────────────────────────┘
             │
        ┌────┴────┬────────────┐
        │          │            │
     ┌──▼──┐  ┌───▼────┐  ┌────▼────┐
     │No   │  │Conflict│  │Already   │
     │conf │  │detected│  │merged    │
     │lict │  │        │  │          │
     │     │  │        │  │          │
     └──┬──┘  └────┬───┘  └────┬─────┘
        │          │           │
        │          ▼           │
        │    ┌─────────────┐  │
        │    │ Create      │  │
        │    │ Conflict    │  │
        │    │ Record      │  │
        │    │ Notify      │  │
        │    │ user: needs │  │
        │    │ review      │  │
        │    └─────┬───────┘  │
        │          │          │
        └──────────┼──────────┘
                   │
            ┌──────▼─────────┐
            │ Return 207     │
            │ Multi-Status   │
            │ with conflicts │
            └──────┬─────────┘
                   │
       ┌───────────▼───────────┐
       │ Client receives       │
       │ response              │
       └───────────┬───────────┘
                   │
       ┌───────────▼────────────────────┐
       │ Update local versions          │
       │ Store conflict records         │
       │ Show resolution dialog to user │
       └───────────┬────────────────────┘
                   │
       ┌───────────▼────────────────────┐
       │ User selects strategy          │
       │ or auto-resolution applies     │
       └───────────┬────────────────────┘
                   │
       ┌───────────▼──────────────────────┐
       │ POST /api/v1/sync/              │
       │ conflict-resolution              │
       │ with resolved version            │
       └───────────┬──────────────────────┘
                   │
       ┌───────────▼──────────┐
       │ Server applies       │
       │ resolved version     │
       │ Increment version    │
       │ Update DB            │
       └───────────┬──────────┘
                   │
       ┌───────────▼────────────────────┐
       │ Return resolved report with    │
       │ new server version             │
       └───────────┬────────────────────┘
                   │
       ┌───────────▼──────────────────┐
       │ Client updates Dexie         │
       │ Clear conflict flag          │
       │ Update Store                 │
       │ Show success message         │
       └──────────────────────────────┘
```

---

## Project Structure Summary

```
FieldTracks/
├─ frontend/               (React PWA)
│  ├─ src/
│  │  ├─ components/       (React components)
│  │  ├─ hooks/            (Custom React hooks)
│  │  ├─ services/         (API, Dexie, Sync)
│  │  ├─ stores/           (Zustand state)
│  │  ├─ utils/            (Utilities)
│  │  ├─ types/            (TypeScript types)
│  │  └─ __tests__/        (Jest + RTL tests)
│  └─ public/              (PWA assets)
│
├─ backend/                (Node.js + Express)
│  ├─ src/
│  │  ├─ routes/           (API endpoints)
│  │  ├─ controllers/      (Request handlers)
│  │  ├─ services/         (Business logic)
│  │  ├─ models/           (Data models)
│  │  ├─ repositories/     (Data access)
│  │  ├─ middleware/       (Express middleware)
│  │  ├─ jobs/             (Background jobs)
│  │  ├─ utils/            (Utilities)
│  │  └─ __tests__/        (Jest tests)
│  ├─ migrations/          (DB schema)
│  └─ seeds/               (Test data)
│
├─ docs/                   (Documentation)
│  ├─ API.md               (API documentation)
│  ├─ ARCHITECTURE.md      (Architecture guide)
│  └─ DEPLOYMENT.md        (Deployment guide)
│
├─ docker-compose.yml      (Local development)
├─ .github/
│  └─ workflows/           (CI/CD pipelines)
└─ README.md
```

---

## Appendix: Technology Stack

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| **Frontend** | | | |
| Framework | React | 18.2+ | UI library |
| State Management | Zustand | 4.0+ | Lightweight store |
| Offline Storage | Dexie.js | 4.0+ | IndexedDB wrapper |
| HTTP Client | Axios/Fetch | - | API requests |
| Styling | Tailwind CSS | 3.0+ | Utility CSS |
| **Backend** | | | |
| Runtime | Node.js | 18+ | JavaScript runtime |
| Framework | Express | 4.18+ | REST API |
| Database | PostgreSQL | 14+ | Main database |
| Cache (Optional) | Redis | 7.0+ | Caching layer |
| **Infrastructure** | | | |
| Container | Docker | 20.0+ | Containerization |
| Deployment | Kubernetes/Cloud | - | Orchestration |
| **Testing** | | | |
| Frontend | Jest + RTL | - | Unit/component tests |
| Backend | Jest + Supertest | - | Unit/integration tests |
| **Monitoring** | | | |
| Logging | Winston/Pino | - | Application logs |
| Tracing | Optional APM | - | Performance monitoring |

