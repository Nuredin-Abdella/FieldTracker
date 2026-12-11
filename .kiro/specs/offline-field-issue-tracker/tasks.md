# Implementation Plan: Offline Field Issue Tracker

## Overview

The Offline Field Issue Tracker is a large-scale enterprise progressive web application built on the PERN stack (PostgreSQL, Express, React, Node.js) with Dexie.js for client-side offline storage. This implementation plan breaks down the feature into discrete, buildable tasks focusing on incremental progress from foundation through deployment. Tasks are organized into phases that enable parallel execution where possible while respecting dependencies.

The plan prioritizes:
1. Foundation setup and core infrastructure
2. Backend services for authentication and report management
3. Offline-first client architecture with synchronization
4. Duplicate detection and conflict resolution
5. Frontend UI/UX for field workers and coordinators
6. Advanced features (RBAC, analytics)
7. Comprehensive testing and deployment

---

## Phase 1: Foundation & Project Setup

### 1. Project Initialization and Infrastructure

- [ ] 1.1 Initialize Node.js backend project with Express, TypeScript, and development tools
  - Set up Vite for frontend build tooling
  - Create folder structure for backend (`src/routes`, `src/services`, `src/middleware`, `src/repositories`)
  - Create folder structure for frontend (`src/components`, `src/services`, `src/stores`, `src/types`)
  - Install core dependencies: express, typescript, dotenv, cors, helmet, bcrypt, jsonwebtoken
  - Configure tsconfig.json for both backend and frontend
  - Set up ESLint and Prettier for code quality
  - _Requirements: 2.1, 6.1_

- [ ] 1.2 Set up PostgreSQL database connection and migration system
  - Install TypeORM or Knex for database migrations
  - Create database connection configuration
  - Set up environment variables (.env template)
  - Create initial migration infrastructure
  - Test connection to PostgreSQL instance
  - _Requirements: 2.1, 7.1_

- [ ] 1.3 Create PostgreSQL database schema and core tables
  - Create `users` table with email, password_hash, role, timestamps
  - Create `reports` table with all required fields (title, description, location, priority, status, versioning fields)
  - Create `activity_logs` table for audit trail operations
  - Create `audit_trails` table with hash chain fields for immutability
  - Create `sync_metadata` table for version tracking
  - Create `conflict_records` table for storing conflict data
  - Create `duplicate_candidates` table for duplicate detection pairs
  - Create `retry_queue` table for failed operations
  - Add indexes on frequently queried columns (creator_id, status, created_at, location)
  - _Requirements: 2.1, 4.1, 4.2_

- [ ] 1.4 Set up testing framework and infrastructure
  - Install Vitest for backend unit tests
  - Install Supertest for API endpoint testing
  - Install React Testing Library for frontend component testing
  - Install Playwright for end-to-end testing
  - Create test configuration files
  - Set up test coverage reporting
  - Create test utilities and fixtures
  - _Requirements: 2.1_

- [ ] 1.5 Configure JWT authentication and session management
  - Install jsonwebtoken and express-jwt middleware
  - Create JWT token generation utility (8-hour access, 30-day refresh)
  - Create JWT verification middleware
  - Set up refresh token rotation strategy
  - Configure secure cookie handling (HTTP-only, SameSite, Secure flags)
  - Create session storage in PostgreSQL
  - _Requirements: 6.1, 6.2_

- [ ] 1.6 Implement password hashing and security middleware
  - Install bcrypt with appropriate work factor (10-12)
  - Create password validation utility (12+ chars, uppercase, lowercase, numbers, special chars)
  - Create password hashing service with PBKDF2 fallback
  - Implement rate limiting middleware for login attempts (5 attempts per 15 minutes)
  - Set up helmet.js for security headers
  - _Requirements: 6.1, 6.4_

---

## Phase 2: Core Backend Services

### 2. User Authentication Service

- [ ] 2.1 Implement user registration endpoint
  - Create POST /api/v1/auth/register route
  - Validate email format and uniqueness against database
  - Validate password strength requirements
  - Hash password with bcrypt
  - Create user record in PostgreSQL
  - Generate JWT tokens and send via secure cookies
  - Log user creation event in audit trail
  - _Requirements: 6.1, 6.4_

- [ ] 2.2 Implement user login endpoint
  - Create POST /api/v1/auth/login route
  - Validate email and password against database
  - Verify password hash matches stored hash
  - Generate JWT access and refresh tokens
  - Create session record with device verification flag
  - Set tokens in HTTP-only secure cookies
  - Log successful/failed login attempts
  - _Requirements: 6.1, 6.2_

- [ ] 2.3 Implement token refresh mechanism
  - Create POST /api/v1/auth/refresh route
  - Validate refresh token integrity and expiration
  - Generate new access token with 8-hour TTL
  - Rotate refresh token with 30-day expiration
  - Update session last_activity_time
  - _Requirements: 6.2_

- [ ] 2.4 Implement password reset flow
  - Create POST /api/v1/auth/forgot-password route (sends reset email)
  - Create POST /api/v1/auth/reset-password route (validates token, updates password)
  - Generate time-limited (1 hour) reset tokens
  - Ensure tokens are single-use
  - Hash new password before storing
  - Log password change in audit trail
  - _Requirements: 6.4_

- [ ] 2.5 Implement session management and logout
  - Create POST /api/v1/auth/logout route
  - Invalidate refresh token in database
  - Clear session record
  - Clear client-side cookies
  - Log logout event
  - _Requirements: 6.2_

### 3. Report Service (Core CRUD)

- [ ] 3.1 Implement report creation service
  - Create POST /api/v1/reports route
  - Validate input (title 10-200 chars, description 20-2000 chars)
  - Validate location coordinates (lat -90 to 90, lng -180 to 180)
  - Validate priority (low, medium, high, critical) enum
  - Assign creator_id from authenticated user
  - Assign unique UUID to report
  - Initialize version numbers (local=1, server=1)
  - Capture creation timestamp and device_id
  - Create activity log entry for creation
  - _Requirements: 1.1, 2.1, 7.1_

- [ ] 3.2 Implement report retrieval service
  - Create GET /api/v1/reports route for listing with pagination
  - Implement filtering by status, priority, creator_id, date range
  - Implement sorting by created_at, modified_at, priority
  - Implement pagination with limit/offset (default 20, max 100)
  - Return reports for authenticated user (coordinators see all, field workers see own)
  - Apply role-based access control (RBAC)
  - Include sync metadata in response
  - _Requirements: 1.2, 5.1, 5.2_

- [ ] 3.3 Implement single report retrieval
  - Create GET /api/v1/reports/:id route
  - Return full report details with all fields
  - Include activity logs and audit trail entries
  - Verify user has permission to view report
  - Return 404 if report not found
  - _Requirements: 1.2, 5.2_

- [ ] 3.4 Implement report update service
  - Create PUT /api/v1/reports/:id route
  - Validate that user is report creator (field worker) or coordinator
  - Validate update fields (title, description, location, priority, category)
  - Increment server_version_number
  - Update modified_at timestamp
  - Track field-level changes for activity log
  - Create activity log entry with old/new values
  - Prevent updates if report is marked as resolved
  - _Requirements: 1.2, 4.1_

- [ ] 3.5 Implement report soft delete service
  - Create DELETE /api/v1/reports/:id route
  - Require coordinator role for deletion
  - Require deletion reason in request
  - Mark report with soft_delete flag instead of physical deletion
  - Capture deleted_by, deleted_at, deletion_reason
  - Create immutable audit trail entry
  - Exclude deleted reports from normal queries (unless explicitly filtered)
  - _Requirements: 1.3, 4.2_

- [ ] 3.6 Implement report restore functionality
  - Create POST /api/v1/reports/:id/restore route
  - Only allow restoration within 30 days of deletion
  - After 30 days, require admin approval
  - Reverse soft_delete flag
  - Create audit trail entry for restoration
  - _Requirements: 1.3_

### 4. Report Status Management

- [ ] 4.1 Implement status transition validation and enforcement
  - Create status transition matrix: Open → {In_Progress, Resolved, Duplicate, Invalid}
  - Create validation service to check valid transitions
  - Enforce field_worker can only transition own reports to In_Progress
  - Enforce coordinator required for all other transitions
  - Reject invalid transitions with descriptive errors
  - _Requirements: 1.4_

- [ ] 4.2 Implement status change endpoint
  - Create PATCH /api/v1/reports/:id/status route
  - Validate new status against transition matrix
  - Require reason/notes for Duplicate and Invalid transitions
  - Update report.status field
  - Capture transition in activity log (previous_status, new_status, reason)
  - Create immutable audit trail entry
  - If transitioning to Resolved, capture resolution_timestamp
  - Mark report read-only after resolution
  - _Requirements: 1.4, 4.1_

### 5. Activity Logging Service

- [ ] 5.1 Implement activity log creation for all operations
  - Create ActivityLogService class
  - Log all report creation, modification, deletion, status changes
  - Capture action_type, user_id, report_id, timestamp, device_id
  - For modifications, capture field_modified, old_value, new_value
  - Include network_status at time of action
  - Log synchronization events with sync_id, operation_count, duration
  - Log duplicate detection events with method, similarity_score
  - _Requirements: 4.1, 4.3_

- [ ] 5.2 Implement activity log retrieval and filtering
  - Create GET /api/v1/reports/:id/activity route
  - Support filtering by action_type, timestamp_range, user_id
  - Return paginated results sorted by timestamp descending
  - Include user names and formatted timestamps
  - Ensure response time < 500ms for typical queries
  - _Requirements: 4.1_

- [ ] 5.3 Implement activity log archival for old records
  - Create background job to archive logs > 90 days old
  - Archive to cold storage table or separate database
  - Maintain query access to archived logs
  - Run nightly or as background process
  - _Requirements: 4.1_

### 6. Audit Trail Service (Immutable Records)

- [ ] 6.1 Implement audit trail creation with hash chain
  - Create AuditTrailService class
  - For each activity log entry, create cryptographic hash (SHA-256)
  - Hash includes: entry_data + previous_hash to create chain
  - Store hash, previous_hash, tamper_detection_flag in audit_trails table
  - Create immutable record that cannot be modified
  - Calculate expiration date (7 days before allowing deletion)
  - _Requirements: 4.2_

- [ ] 6.2 Implement audit trail verification and tamper detection
  - Create verification function to validate hash chain integrity
  - On query, verify each hash in chain against stored hash
  - If verification fails, set tamper_detected flag and log alert
  - Prevent modification of subsequent entries if tampering detected
  - Create Tamper_Alert in audit trail
  - _Requirements: 4.2_

- [ ] 6.3 Implement audit trail queries and reporting
  - Create GET /api/v1/audit-trails route
  - Support filtering by report_id, user_id, action_type, timestamp_range
  - Support filtering by severity (Info, Warning, Critical)
  - Return paginated results sorted by timestamp descending (< 1 second response)
  - Create audit report export function (PDF/CSV)
  - Include hash chain verification status in export
  - _Requirements: 4.3_

### 7. Input Validation and Security Middleware

- [ ] 7.1 Implement input validation middleware
  - Create validation middleware for all API routes
  - Validate JSON structure and field types
  - Implement whitelist of allowed fields (prevent injection)
  - Remove leading/trailing whitespace
  - Escape special characters in text fields
  - Validate arrays and nested objects
  - Return 400 with field-specific error messages
  - _Requirements: 7.1_

- [ ] 7.2 Implement RBAC (Role-Based Access Control) middleware
  - Create authentication middleware to verify JWT tokens
  - Create authorization middleware to check user roles and permissions
  - Define permission matrix: field_worker, coordinator, admin roles
  - Check permissions before allowing resource access
  - Log unauthorized attempts in audit trail
  - Return 403 with generic error (no permission details)
  - _Requirements: 5.1, 5.2, 5.3_

- [ ] 7.3 Implement error handling middleware
  - Create centralized error handler for all routes
  - Catch and format validation errors
  - Catch and format database errors
  - Catch and format authentication/authorization errors
  - Catch and format unexpected errors (500)
  - Log errors with context (user_id, request_id, path)
  - Return appropriate HTTP status codes
  - Don't expose sensitive error details to client
  - _Requirements: 2.1_

---

## Phase 3: Offline Storage & Synchronization

### 8. Dexie.js Setup and Local Storage Schema

- [ ] 8.1 Initialize Dexie database schema for offline storage
  - Create Dexie database instance with version tracking
  - Define table schema for: reports, activity_logs, sync_metadata, sync_queue, conflict_records, user_profiles
  - Create indexes on: creator_id, status, created_at, report_id, last_sync_at
  - Implement lazy-loading for large fields (attachments, activity logs)
  - _Requirements: 2.1_

- [ ] 8.2 Implement report storage in Dexie
  - Create DexieService.addReport() to store reports locally
  - Create DexieService.updateReport() with version tracking
  - Create DexieService.getReport() for single report retrieval
  - Create DexieService.getAllReports() with filtering support
  - Create DexieService.deleteReport() for local deletion
  - Assign temporary UUIDs for offline-created reports
  - _Requirements: 2.1_

- [ ] 8.3 Implement sync queue management in Dexie
  - Create sync_queue table schema with operation tracking
  - Track operation_type (create/update/delete), report_id, data, attempt_count
  - Implement FIFO queue processing order
  - Add retry metadata: last_attempt_timestamp, next_retry_timestamp
  - Create functions to add/remove/query queued operations
  - _Requirements: 2.4_

- [ ] 8.4 Implement storage quota management and LRU eviction
  - Create getStorageUsage() function to check quota
  - Implement LRU cache eviction when approaching 50MB limit
  - Prioritize retaining recent reports and pending operations
  - Prompt user before purging archived data
  - Create clearOldRecords() function to remove records > 90 days old
  - _Requirements: 2.1_

### 9. Synchronization Engine

- [ ] 9.1 Implement three-way merge algorithm
  - Create SyncService.calculateThreeWayMerge() function
  - Compare local_version, server_version, and common_ancestor_version
  - Identify conflicting fields (modified on both sides)
  - For non-conflicting fields, automatically merge changes
  - For conflicting fields, return merge conflict information
  - _Requirements: 2.2, 2.3_

- [ ] 9.2 Implement automatic sync trigger on connectivity restoration
  - Create connectivity detection service (online/offline listeners)
  - Trigger sync automatically when connectivity is restored
  - Display sync status indicator to user
  - Prevent conflicting modifications during sync
  - Queue operations that occur during sync for next cycle
  - _Requirements: 2.2_

- [ ] 9.3 Implement bidirectional sync endpoint
  - Create POST /api/v1/sync route
  - Accept batch of up to 100 pending operations from client
  - For each operation, check for conflicts against server version
  - Apply three-way merge for conflicted operations
  - Apply conflict resolution strategy for unresolvable conflicts
  - Return sync response with operation results
  - Update server_version_number for each synced report
  - Log sync event with operation_count, conflict_count, duration
  - _Requirements: 2.2_

- [ ] 9.4 Implement conflict detection and flagging
  - Detect when local_version_number != server_version_number
  - Create conflict record with both versions and common ancestor
  - Invoke conflict resolution subsystem
  - Flag report as conflicted until resolved
  - Prevent editing of conflicted reports
  - _Requirements: 2.3_

- [ ] 9.5 Implement role-based conflict resolution strategy
  - Implement resolution logic: IF local_modifier=field_worker AND server_modifier=coordinator, THEN prefer_local_version
  - If both are field workers, apply Last_Write_Wins (compare timestamps)
  - Otherwise, prefer server_version
  - Create ConflictRecord with resolution_strategy, resolved_by, resolution_timestamp
  - Log conflict resolution in audit trail as Priority_Override
  - _Requirements: 2.3_

### 10. Retry Queue and Fault Tolerance

- [ ] 10.1 Implement retry queue with exponential backoff
  - Create RetryQueueService for managing failed operations
  - Implement exponential backoff: retry_interval = min(1s * 2^(attempt-1), 32s)
  - Add operation to queue on sync failure (attempt_count=1)
  - Calculate next_retry_timestamp based on exponential backoff
  - Store in retry_queue table in both Dexie and PostgreSQL
  - _Requirements: 2.4_

- [ ] 10.2 Implement retry processing on network restoration
  - On connectivity restoration, fetch Retry_Queue items
  - Process up to 20 concurrent requests
  - Process in FIFO order
  - Increment attempt_count on each retry
  - After 5 consecutive failures over 2 hours, escalate to coordinator
  - _Requirements: 2.4_

- [ ] 10.3 Implement manual retry and queue management UI
  - Create sync queue viewer component on backend
  - Allow coordinators to manually retry failed operations
  - Reset attempt_count to 0 on manual retry
  - Display queue status (operation_count, oldest_operation_age)
  - Alert user when queue exceeds 500 pending operations
  - _Requirements: 2.4_

---

## Phase 4: Duplicate Prevention & Detection

### 11. Duplicate Detection Algorithm

- [ ] 11.1 Implement Levenshtein distance calculation
  - Create levenshteinDistance() utility function
  - Calculate character-level edit distance between strings
  - Normalize strings (lowercase, trim whitespace)
  - Return similarity score 0-100%
  - Optimize for performance (dynamic programming)
  - _Requirements: 3.1_

- [ ] 11.2 Implement semantic analysis for duplicate detection
  - Create semantic similarity analysis function
  - Extract keywords from title and description
  - Compare keyword overlap and contextual similarity
  - Return semantic similarity score 0-100%
  - Consider location proximity (5km radius) in analysis
  - _Requirements: 3.1, 3.2_

- [ ] 11.3 Implement client-side duplicate warning during report creation
  - Create DuplicateDetectionService on frontend
  - On report form completion, calculate Levenshtein_Distance to existing reports
  - If score >= 85%, display warning with matched reports
  - On semantic analysis match >= 75%, display semantic match explanation
  - Allow user to acknowledge warning and submit despite duplicates
  - Log user decision (Duplicate_Warning_Acknowledged) in report metadata
  - _Requirements: 3.1_

### 12. Background Duplicate Scanning

- [ ] 12.1 Implement background async duplicate scanning job
  - Create background job triggered on report sync
  - Scan new/updated reports for duplicates asynchronously
  - Use both Levenshtein and Semantic analysis methods
  - Consider reports created within past 30 days and 5km radius
  - Create DuplicateCandidate records for matches >= 80% combined score
  - Store detection_method, similarity_score, detection_timestamp
  - _Requirements: 3.2_

- [ ] 12.2 Implement duplicate candidate review queue
  - Create GET /api/v1/duplicates route for coordinators
  - Return duplicate candidates sorted by combined_score descending
  - Include both reports side-by-side for comparison
  - Highlight matching terms
  - Support filtering by status (pending, confirmed, rejected)
  - _Requirements: 3.2_

- [ ] 12.3 Implement duplicate confirmation/rejection endpoints
  - Create POST /api/v1/duplicates/:id/confirm route
  - Create POST /api/v1/duplicates/:id/reject route
  - On confirmation, mark lower-priority report as Duplicate status
  - Link secondary report to primary report
  - Retain both reports for audit purposes
  - On rejection, record rejection with coordinator_id, timestamp
  - Store rejection for model training
  - _Requirements: 3.2_

### 13. Duplicate Consolidation

- [ ] 13.1 Implement duplicate consolidation workflow
  - Create POST /api/v1/duplicates/:id/consolidate route
  - Accept primary_report_id selection from coordinator
  - Merge Activity_Logs from both reports (preserve creator_id, timestamp)
  - Update all references to point to primary report
  - Increment primary report version
  - Create immutable consolidation record in audit trail
  - _Requirements: 3.3_

- [ ] 13.2 Implement consolidation client sync
  - On consolidation, trigger re-synchronization to all clients
  - Update clients viewing either report with consolidation status
  - Merge local reports if present in multiple caches
  - Update sync metadata for affected reports
  - _Requirements: 3.3_

---

## Phase 5: Frontend Architecture & State Management

### 14. React Project Setup and Component Structure

- [ ] 14.1 Set up Vite + React + TypeScript frontend
  - Create React app with Vite builder
  - Configure TypeScript for strict type checking
  - Set up routing with React Router v6
  - Install state management (Zustand)
  - Install HTTP client (Axios or fetch wrapper)
  - Install UI library (optional: Material-UI, Tailwind)
  - _Requirements: 2.1_

- [ ] 14.2 Create component folder structure and layout components
  - Create folder structure: components, services, stores, hooks, types, utils, constants
  - Create MainLayout component with Navbar, Sidebar, main content area
  - Create Navbar with sync status, network indicator, user menu
  - Create Sidebar with navigation links and quick stats
  - Create ErrorBoundary wrapper for error handling
  - _Requirements: 2.1_

- [ ] 14.3 Implement state management with Zustand
  - Create authStore for user, tokens, permissions
  - Create reportStore for reports, filters, pagination
  - Create syncStore for queue, conflicts, progress
  - Create uiStore for notifications, loading state
  - Create networkStore for online/offline status
  - Set up store persistence for critical data
  - _Requirements: 2.1_

- [ ] 14.4 Implement routing configuration
  - Create route for /auth/login (unauthenticated only)
  - Create route for /auth/register (unauthenticated only)
  - Create route for /reports (authenticated)
  - Create route for /reports/:id (authenticated)
  - Create route for /reports/new (authenticated)
  - Create route for /duplicates (coordinators only)
  - Create route for /admin (admin only)
  - Protect routes with authentication guards
  - _Requirements: 2.1_

### 15. Frontend Services and Utilities

- [ ] 15.1 Implement APIClient service with auth token management
  - Create APIClient class wrapping Fetch or Axios
  - Implement GET, POST, PUT, DELETE methods
  - Automatically add Authorization header with JWT token
  - Implement token refresh on 401 response
  - Implement request retry on network failure
  - Log all requests/responses in development
  - _Requirements: 2.1_

- [ ] 15.2 Implement DexieService for offline operations
  - Create DexieService class for IndexedDB operations
  - Implement initialize(), addReport(), updateReport(), deleteReport()
  - Implement getAllReports() with filtering and pagination
  - Implement getQueuedOperations() and queue management
  - Implement getSyncMetadata() and updateSyncMetadata()
  - Implement storage quota checking and LRU eviction
  - _Requirements: 2.1_

- [ ] 15.3 Implement SyncService for bidirectional synchronization
  - Create SyncService class with sync coordination
  - Implement initializeSync() to set up sync listeners
  - Implement triggerSync() to start sync process
  - Implement calculateThreeWayMerge() for conflict detection
  - Implement resolveConflict() with role-based strategy
  - Implement retryFailedOperations() with exponential backoff
  - Implement getQueueStatus() for UI display
  - _Requirements: 2.2, 2.3, 2.4_

- [ ] 15.4 Implement network detection and sync triggers
  - Create NetworkDetectionService to monitor online/offline status
  - Use navigator.onLine and online/offline events
  - Update networkStore on status changes
  - Trigger sync automatically on connectivity restoration
  - Display sync status indicator
  - Queue operations during offline period
  - _Requirements: 2.1, 2.2_

- [ ] 15.5 Implement client-side encryption for sensitive data
  - Create encryption utility using SubtleCrypto API
  - Encrypt tokens and credentials before storing in Dexie
  - Use AES-256-GCM encryption
  - Derive encryption key from user password via PBKDF2
  - Store encryption key separately from encrypted data
  - _Requirements: 6.3_

### 16. Custom React Hooks

- [ ] 16.1 Implement useAuth hook for authentication logic
  - Create useAuth hook to access authStore
  - Implement login(email, password) function
  - Implement logout() function
  - Implement hasPermission(action) check
  - Implement useEffect to verify token on mount
  - _Requirements: 2.1_

- [ ] 16.2 Implement useReports hook for report operations
  - Create useReports hook to manage report state
  - Implement getReports(filter, pagination)
  - Implement getReport(id)
  - Implement createReport(data)
  - Implement updateReport(id, data)
  - Implement deleteReport(id)
  - Implement useEffect for local/server sync
  - _Requirements: 2.1_

- [ ] 16.3 Implement useSync hook for sync operations
  - Create useSync hook to manage sync state
  - Implement triggerSync() function
  - Implement resolveConflict(reportId, strategy)
  - Implement retryFailedOperations()
  - Track sync progress, queue length, last sync time
  - _Requirements: 2.2, 2.3_

- [ ] 16.4 Implement useNetworkStatus hook for connectivity
  - Create useNetworkStatus hook
  - Return current online/offline status
  - Trigger callbacks on status changes
  - Coordinate with sync service
  - _Requirements: 2.1_

---

## Phase 6: Frontend Features (Forms & UI Components)

### 17. Report Creation and Editing

- [ ] 17.1 Implement ReportForm component for creation and editing
  - Create form with fields: title, description, location, priority, category
  - Implement client-side validation (title 10-200, description 20-2000)
  - Display validation errors inline
  - Implement location picker (map or address input)
  - Support priority dropdown (Low, Medium, High, Critical)
  - Support category selection
  - Track form state and dirty fields
  - _Requirements: 1.1, 1.2, 7.1_

- [ ] 17.2 Implement duplicate warning display during creation
  - Integrate DuplicateDetectionService into form
  - On form completion, calculate similarity to existing reports
  - If Levenshtein >= 85%, display warning with matched reports
  - If semantic match >= 75%, display semantic explanation
  - Allow user to acknowledge and proceed
  - Log decision in report metadata
  - _Requirements: 3.1_

- [ ] 17.3 Implement report submission (online/offline)
  - Create form submission handler
  - If online: POST to /api/v1/reports immediately
  - If offline: Store in Dexie with temporary UUID, add to sync queue
  - Show success toast with server ID if online
  - Show "pending sync" indicator if offline
  - Redirect to report detail on success
  - _Requirements: 1.1, 2.1, 2.2_

- [ ] 17.4 Implement report edit form with version tracking
  - Load report from API or Dexie
  - Display editable fields with current values
  - Track field changes and show dirty indicator
  - Implement save handler (online: PUT, offline: update Dexie + queue)
  - Show version number and last modified info
  - Prevent editing if report is in Resolved or conflicted state
  - _Requirements: 1.2, 2.1_

### 18. Report Viewing and List Management

- [ ] 18.1 Implement ReportList component with filtering and pagination
  - Create list view showing reports in table format
  - Display: title, status, priority, creator, created_at, modified_at
  - Implement pagination (20 per page, with page navigation)
  - Implement search box (searches title and description)
  - Implement filter dropdown for status (Open, In Progress, Resolved, etc.)
  - Implement filter dropdown for priority
  - Implement filter dropdown for creator (coordinators only)
  - Highlight offline reports with sync pending indicator
  - _Requirements: 1.2, 5.1, 5.2_

- [ ] 18.2 Implement report detail view component
  - Create detail page showing full report information
  - Display read-only fields with formatted values
  - Show location on embedded map
  - Show activity timeline with all modifications
  - Show resolution status if applicable
  - Display conflict indicator if present
  - Add edit button (if user has permission)
  - Add delete button (coordinators only)
  - _Requirements: 1.2, 4.1_

- [ ] 18.3 Implement activity history timeline
  - Create ActivityTimeline component
  - Display all activity log entries in chronological order
  - Show action_type, timestamp, user name, details
  - For modifications, show old_value → new_value
  - For status changes, show reason
  - For syncs, show operation_count and conflicts
  - Paginate activity entries (10 per page)
  - _Requirements: 4.1, 4.3_

### 19. Synchronization UI

- [ ] 19.1 Implement sync status indicator component
  - Create SyncStatusIndicator in navbar
  - Display "Synced", "Syncing", "Pending", "Error" status
  - Show queue length (X pending operations)
  - Show last sync time (e.g., "5 minutes ago")
  - Display tooltip with sync progress
  - Add manual sync button
  - _Requirements: 2.1, 2.2_

- [ ] 19.2 Implement network status indicator
  - Create NetworkStatusIndicator component
  - Display "Online" (green), "Offline" (gray) status
  - Show connectivity changes with toast notification
  - Display estimated time until sync on restoration
  - _Requirements: 2.1_

- [ ] 19.3 Implement conflict resolution modal
  - Create ConflictResolutionModal component
  - Display side-by-side comparison of local vs. server versions
  - Highlight field-level differences
  - Show modification timestamps and users
  - Provide resolution strategy options
  - Allow user to choose strategy or manually resolve
  - On resolution, update report and retry sync
  - _Requirements: 2.3_

- [ ] 19.4 Implement sync queue viewer for debugging
  - Create SyncQueueViewer component (admin/coordinator only)
  - Display all pending operations (create, update, delete)
  - Show operation details: report_id, type, timestamp, attempt_count
  - Show retry queue with next_retry_timestamp
  - Provide manual retry button for each operation
  - Provide clear queue button
  - Show storage usage and quota
  - _Requirements: 2.4_

### 20. User Authentication UI

- [ ] 20.1 Implement login form component
  - Create LoginForm component with email and password fields
  - Implement form validation (email format, password required)
  - Implement submit handler calling useAuth().login()
  - Show loading spinner during submission
  - Display error messages from API
  - On new device, prompt for verification email code
  - Redirect to /reports on success
  - Add "Forgot password" link
  - _Requirements: 6.1, 6.2_

- [ ] 20.2 Implement registration form component
  - Create RegisterForm component
  - Collect email, password, password confirmation, name
  - Implement password strength validator
  - Implement password confirmation check
  - Show password requirements (12+ chars, uppercase, lowercase, numbers, special)
  - Implement submit handler calling API
  - Redirect to login on success
  - _Requirements: 6.1_

- [ ] 20.3 Implement password reset flow
  - Create ForgotPasswordForm for email input
  - Create ResetPasswordForm for token + new password
  - Send reset email via POST /api/v1/auth/forgot-password
  - Validate reset token via email link
  - Submit new password via POST /api/v1/auth/reset-password
  - Redirect to login on success
  - _Requirements: 6.4_

---

## Phase 7: Advanced Features (RBAC, Dashboards)

### 21. Role-Based Access Control UI

- [ ] 21.1 Implement coordinator dashboard and features
  - Create CoordinatorDashboard component
  - Show statistics: total reports, by status, by priority
  - Display priority queue (high/critical unresolved)
  - Show pending duplicate review queue
  - Show failed syncs requiring attention
  - Add quick actions: view all reports, review duplicates
  - _Requirements: 5.1, 5.2_

- [ ] 21.2 Implement field worker dashboard
  - Create FieldWorkerDashboard component
  - Show my reports statistics
  - Show recently modified reports
  - Show offline pending operations
  - Show sync status
  - Quick action: create new report
  - _Requirements: 5.1, 5.2_

- [ ] 21.3 Implement report status transition UI
  - Create status button showing current status
  - On click, show available transitions based on user role
  - For Duplicate/Invalid transitions, require reason/linked report
  - On selection, show confirmation with details
  - Submit transition via PATCH /api/v1/reports/:id/status
  - Show success/error message
  - _Requirements: 1.4, 5.1_

### 22. Duplicate Review and Consolidation

- [ ] 22.1 Implement duplicate review queue page
  - Create DuplicateReviewPage (coordinators only)
  - Display duplicate candidates sorted by score
  - Show both reports side-by-side
  - Highlight matching terms
  - Display Levenshtein and semantic scores
  - _Requirements: 3.2, 3.3_

- [ ] 22.2 Implement duplicate confirmation/rejection UI
  - Add "Confirm Duplicate" button on duplicate pair
  - Add "Not a Duplicate" button
  - On confirmation, show consolidation dialog
  - Allow coordinator to select primary report
  - Show merge preview
  - On submission, create consolidated report
  - _Requirements: 3.2, 3.3_

---

## Phase 8: Testing & Quality Assurance

### 23. Unit Tests (Backend Services)

- [ ] 23.1 Write unit tests for authentication service*
  - Test password hashing and comparison
  - Test JWT token generation and validation
  - Test password strength validation
  - Test email validation and uniqueness checks
  - Test password reset flow
  - _Requirements: 6.1, 6.2, 6.4_

- [ ] 23.2 Write unit tests for report service*
  - Test report creation with validation
  - Test report update with version tracking
  - Test report retrieval with filtering
  - Test soft deletion and restoration
  - Test report status transitions
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 23.3 Write unit tests for sync service*
  - Test three-way merge algorithm
  - Test conflict detection and resolution
  - Test role-based conflict strategy
  - Test exponential backoff calculation
  - Test queue management
  - _Requirements: 2.2, 2.3, 2.4_

- [ ] 23.4 Write unit tests for duplicate detection*
  - Test Levenshtein distance calculation
  - Test semantic similarity scoring
  - Test duplicate candidate creation
  - Test background scanning logic
  - _Requirements: 3.1, 3.2_

### 24. Unit Tests (Frontend Components)

- [ ] 24.1 Write unit tests for report form component*
  - Test form validation on input
  - Test form submission (online/offline)
  - Test duplicate warning display
  - Test error message display
  - Test field-level validation
  - _Requirements: 1.1, 1.2, 3.1_

- [ ] 24.2 Write unit tests for report list component*
  - Test report rendering
  - Test filtering functionality
  - Test pagination
  - Test search functionality
  - Test sync indicator display
  - _Requirements: 1.2, 2.1_

- [ ] 24.3 Write unit tests for sync UI components*
  - Test sync status indicator display
  - Test network status indicator
  - Test conflict resolution modal
  - Test sync queue viewer
  - _Requirements: 2.1, 2.2, 2.3_

### 25. Integration Tests (API Endpoints)

- [ ] 25.1 Write integration tests for authentication endpoints*
  - Test /api/v1/auth/register with valid/invalid data
  - Test /api/v1/auth/login with correct/incorrect credentials
  - Test /api/v1/auth/refresh token refresh
  - Test /api/v1/auth/logout
  - Test /api/v1/auth/reset-password
  - _Requirements: 6.1, 6.2, 6.4_

- [ ] 25.2 Write integration tests for report endpoints*
  - Test POST /api/v1/reports (create)
  - Test GET /api/v1/reports (list with filters)
  - Test GET /api/v1/reports/:id (single)
  - Test PUT /api/v1/reports/:id (update)
  - Test DELETE /api/v1/reports/:id (delete)
  - Test PATCH /api/v1/reports/:id/status (status change)
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 25.3 Write integration tests for sync endpoint*
  - Test POST /api/v1/sync with pending operations
  - Test conflict detection and resolution
  - Test version number updates
  - Test batch operation processing (up to 100)
  - _Requirements: 2.2, 2.3_

- [ ] 25.4 Write integration tests for duplicate endpoints*
  - Test GET /api/v1/duplicates (list candidates)
  - Test POST /api/v1/duplicates/:id/confirm
  - Test POST /api/v1/duplicates/:id/reject
  - _Requirements: 3.2, 3.3_

### 26. End-to-End Tests (Critical Workflows)

- [ ] 26.1 Write E2E test for offline report creation and sync*
  - Disable network, create report
  - Verify report stored in Dexie
  - Verify operation added to sync queue
  - Restore network
  - Verify sync triggered automatically
  - Verify report successfully synced
  - Verify server version number updated
  - _Requirements: 1.1, 2.1, 2.2_

- [ ] 26.2 Write E2E test for conflict detection and resolution*
  - Create report online
  - Modify offline on client
  - Modify on server simultaneously
  - Trigger sync
  - Verify conflict detected
  - Resolve conflict with field-worker-priority strategy
  - Verify resolution persisted
  - _Requirements: 2.3_

- [ ] 26.3 Write E2E test for duplicate detection workflow*
  - Create report (online)
  - Create similar report
  - Verify duplicate warning shown
  - Acknowledge and submit
  - Wait for background duplicate scan
  - Verify duplicate candidate created
  - Review and confirm as coordinator
  - Verify consolidation successful
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 26.4 Write E2E test for authentication and permissions*
  - Register new user
  - Login with credentials
  - Verify token stored and auto-included in requests
  - Attempt unauthorized action (should be blocked)
  - Logout and verify session cleared
  - _Requirements: 6.1, 6.2, 5.1_

### 27. Property-Based Tests (Sync Correctness)

- [ ] 27.1 Write property tests for three-way merge correctness*
  - **Property 1: Merge Idempotence** - Merging twice produces same result
  - **Validates: Requirements 2.2**
  - Test with arbitrary local, server, ancestor versions
  - Verify merge(merge(local, server, ancestor)) == merge(local, server, ancestor)

- [ ] 27.2 Write property tests for conflict resolution consistency*
  - **Property 2: Conflict Resolution Determinism** - Same inputs produce same output
  - **Validates: Requirements 2.3**
  - Test with arbitrary role combinations (field_worker, coordinator)
  - Verify resolve(A, strategy) == resolve(A, strategy) for identical inputs

- [ ] 27.3 Write property tests for version number monotonicity*
  - **Property 3: Version Monotonicity** - Versions always increase or stay same
  - **Validates: Requirements 2.2, 2.3**
  - Test with arbitrary sync operations
  - Verify version_n >= version_(n-1) for all sequences

- [ ] 27.4 Write property tests for Levenshtein distance properties*
  - **Property 4: Distance Symmetry** - Distance(A, B) == Distance(B, A)
  - **Validates: Requirements 3.1**
  - Test with arbitrary string pairs
  - Verify distance calculations are symmetric

---

## Phase 9: Security & Performance

### 28. Security Implementation and Testing

- [ ] 28.1 Implement HTTPS/TLS enforcement
  - Configure Express to require HTTPS in production
  - Set up SSL/TLS certificates
  - Redirect HTTP to HTTPS
  - Set HSTS header (Strict-Transport-Security)
  - _Requirements: 6.3_

- [ ] 28.2 Implement data encryption at rest
  - Encrypt sensitive data in PostgreSQL (passwords, tokens, PII)
  - Use AES-256-GCM encryption with key management system
  - Encrypt sensitive data in Dexie (tokens, cached credentials)
  - Create key rotation mechanism
  - _Requirements: 6.3_

- [ ] 28.3 Write security tests (OWASP Top 10)*
  - Test SQL injection prevention (parameterized queries)
  - Test XSS prevention (input escaping, CSP headers)
  - Test CSRF prevention (CSRF tokens on state-changing operations)
  - Test broken authentication (session fixation, weak passwords)
  - Test broken access control (authorization bypass attempts)
  - Test sensitive data exposure (logging, error messages)
  - _Requirements: 6.1, 6.3, 7.1_

### 29. Performance Optimization

- [ ] 29.1 Implement database query optimization*
  - Create indexes on frequently queried columns
  - Optimize sync query (fetch only updated records since last sync)
  - Implement pagination in all list endpoints
  - Add query result caching (Redis optional)
  - _Requirements: 2.1, 2.2_

- [ ] 29.2 Implement frontend performance optimization*
  - Code split React components
  - Implement lazy loading for report lists
  - Memoize expensive calculations
  - Optimize re-renders with React.memo
  - Implement virtual scrolling for large lists
  - _Requirements: 2.1_

- [ ] 29.3 Write performance tests*
  - Load test sync endpoint with 100+ concurrent requests
  - Verify response time < 1 second for typical queries
  - Test offline queue processing with 500+ operations
  - Test Levenshtein distance calculation performance on 1000+ reports
  - _Requirements: 2.1, 2.2, 3.1_

---

## Phase 10: Deployment & Documentation

### 30. Deployment Configuration

- [ ] 30.1 Configure production build and optimization
  - Set up TypeScript compilation for production
  - Configure Vite build for frontend (minification, tree-shaking)
  - Set up environment variables for production
  - Create production database migration scripts
  - _Requirements: 2.1_

- [ ] 30.2 Set up Docker containerization (optional)*
  - Create Dockerfile for backend
  - Create Dockerfile for frontend
  - Create docker-compose.yml for full stack
  - Set up health checks
  - _Requirements: 2.1_

- [ ] 30.3 Create deployment guide
  - Document prerequisites (Node.js, PostgreSQL versions)
  - Document installation steps
  - Document environment configuration
  - Document database setup and migration
  - Document deployment to production environment
  - _Requirements: 2.1_

### 31. Documentation

- [ ] 31.1 Write API documentation*
  - Document all REST endpoints with examples
  - Document request/response schemas
  - Document authentication requirements
  - Document error codes and messages
  - Document rate limiting and quotas
  - _Requirements: 2.1_

- [ ] 31.2 Write user guide documentation*
  - Guide for field workers on creating/editing reports
  - Guide for coordinators on reviewing reports
  - Guide on working offline and sync behavior
  - Guide on handling conflicts
  - Troubleshooting common issues
  - _Requirements: 1.1, 1.2, 2.1_

- [ ] 31.3 Write developer guide documentation*
  - Architecture overview and design patterns
  - Setup instructions for development environment
  - Guide on running tests and linting
  - Contribution guidelines
  - Debugging and logging procedures
  - _Requirements: 2.1_

---

## Checkpoint - Phase 1 Complete
- Ensure all tests pass, ask the user if questions arise.

---

## Notes

- **MVP Scope**: Phase 1-6 and Phase 8 (unit/integration tests) constitute the MVP
- **Nice-to-Have**: Phase 7 (advanced dashboards), Phase 8 (E2E/property tests), Phase 29 (performance optimization)
- **Optional Tasks**: All tasks marked with `*` are optional and can be deferred or executed in parallel
- **Testing Strategy**: 
  - Mandatory: Unit tests for all services, integration tests for all endpoints
  - Optional: E2E and property-based tests for advanced correctness verification
  - Security tests recommended before production deployment
- **Parallelization**: Backend services (Phase 2-4) can be developed in parallel with frontend setup (Phase 5)
- **Offline-First Philosophy**: Sync, conflict resolution, and retry logic are core requirements, not optional
- **Field Worker Priority**: Conflict resolution always prefers field worker changes over coordinator changes
- **Incremental Delivery**: Each phase builds on previous phases; validate at checkpoints before proceeding

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5", "3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "4.1", "4.2", "5.1", "5.2", "5.3", "6.1", "6.2", "6.3", "7.1", "7.2", "7.3", "14.1", "14.2", "14.3", "14.4", "15.1"] },
    { "id": 2, "tasks": ["8.1", "8.2", "8.3", "8.4", "15.2", "15.3", "15.4", "15.5"] },
    { "id": 3, "tasks": ["9.1", "9.2", "9.3", "9.4", "9.5", "10.1", "10.2", "10.3", "11.1", "11.2", "11.3", "16.1", "16.2", "16.3", "16.4"] },
    { "id": 4, "tasks": ["12.1", "12.2", "12.3", "13.1", "13.2", "17.1", "17.2", "17.3", "17.4", "18.1", "18.2", "18.3"] },
    { "id": 5, "tasks": ["19.1", "19.2", "19.3", "19.4", "20.1", "20.2", "20.3"] },
    { "id": 6, "tasks": ["21.1", "21.2", "21.3", "22.1", "22.2"] },
    { "id": 7, "tasks": ["23.1", "23.2", "23.3", "23.4", "24.1", "24.2", "24.3", "25.1", "25.2", "25.3", "25.4", "26.1", "26.2", "26.3", "26.4", "27.1", "27.2", "27.3", "27.4", "28.1", "28.2", "28.3", "29.1", "29.2", "29.3"] },
    { "id": 8, "tasks": ["30.1", "30.2", "30.3", "31.1", "31.2", "31.3"] }
  ]
}
```
