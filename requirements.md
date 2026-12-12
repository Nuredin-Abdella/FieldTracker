# Requirements Document

**Project**: FieldTracks - Offline Field Issue Tracker  
**Version**: 1.0  
**Status**: Draft  
**Created**: 2024-01-15

## Introduction

### Purpose
This document specifies the requirements to enhance FieldTracks to fully align with the project requirements document for a full-stack field issue reporting application with offline support and synchronization capabilities.

### Scope
This specification covers enhancements to the existing FieldTracks application to add:
- Infrastructure category classification
- Complete status workflow (draft through resolution)
- Synchronization status visualization
- Activity history timeline
- Full bidirectional sync implementation
- Automated testing suite

### Audience
- Development Team
- Product Owner
- QA Engineers
- Project Stakeholders

## Requirements

### R1: Report Category Classification

**Priority**: High  
**Type**: Functional  
**Status**: Not Implemented

The system must allow users to categorize field reports by infrastructure problem type to enable efficient filtering and prioritization.

**Sub-requirements**:

**R1.1**: The system must provide the following report categories:
- `broken_water_point` - Water infrastructure failures
- `damaged_equipment` - Equipment damage or malfunction
- `service_interruption` - Service outages or interruptions
- `safety_concern` - Safety hazards or concerns
- `maintenance_required` - Scheduled or required maintenance

**R1.2**: The category field must be required when creating or editing a report.

**R1.3**: The category must be displayed in all report views (list, details, cards).

**R1.4**: Users must be able to filter reports by category.

**R1.5**: Category changes must be logged in the activity history.

**Rationale**: Categorization enables coordinators to quickly identify and prioritize reports by infrastructure type, improving response time for critical issues.

**Acceptance Criteria**:
- Category dropdown appears on create/edit forms
- Cannot submit report without selecting category
- Category displays with appropriate icon in report lists
- Category filter works in combination with other filters
- Category changes appear in activity log

---

### R2: Status Workflow Management

**Priority**: High  
**Type**: Functional  
**Status**: Partially Implemented (requires updates)

The system must implement a complete status workflow from draft creation through resolution, with proper state transitions and role-based permissions.

**Sub-requirements**:

**R2.1**: The system must support these report status states:
- `draft` - Report saved locally, not submitted
- `submitted` - Report submitted for coordinator review  
- `assigned` - Report assigned to field team
- `in_progress` - Work actively underway
- `resolved` - Issue fixed and closed
- `rejected` - Report rejected as invalid/duplicate

**R2.2**: The system must enforce valid status transitions:
```
draft ? submitted
submitted ? assigned | rejected
assigned ? in_progress | submitted (reassign)
in_progress ? resolved | assigned (reassign)
resolved ? submitted (reopen)
rejected ? submitted (reopen)
```

**R2.3**: The system must reject invalid status transitions with descriptive error messages.

**R2.4**: Status change permissions must be role-based:
- Field Workers: Can create drafts and submit (draft ? submitted only)
- Coordinators: Can assign, progress, resolve, reject
- Admins: Can perform any status transition

**R2.5**: All status changes must be logged with: who changed, when, old status, new status, optional notes.

**Rationale**: A defined workflow ensures reports progress systematically through review, assignment, work, and resolution stages, preventing confusion and tracking accountability.

**Acceptance Criteria**:
- All 6 status states exist in database and UI
- Invalid transitions return 400 error with explanation
- Status badges display correct colors for each state
- Role permissions are enforced server-side
- Status changes appear in activity timeline with full details

---

### R3: Synchronization Status Visualization

**Priority**: High  
**Type**: Functional  
**Status**: Not Implemented

The system must clearly display the synchronization state of each report so users understand whether their data is backed up to the server.

**Sub-requirements**:

**R3.1**: The system must display sync status badges for each report:
- **Pending** (Yellow/Amber) - Operation queued, waiting to sync
- **Synchronized** (Green) - Successfully synced with server
- **Failed** (Red) - Sync error occurred

**R3.2**: Sync badges must appear in:
- All Reports page (list view)
- My Reports page  
- Dashboard recent reports
- Admin dashboard report table

**R3.3**: The system must display a pending operations counter in the UI header/sidebar showing count of unsynced changes.

**R3.4**: Failed sync reports must show a "Retry Sync" button that re-queues the operation.

**R3.5**: Sync badges must update in real-time after successful sync without requiring page refresh.

**Rationale**: Clear sync status prevents user confusion about data backup state and builds confidence in offline functionality.

**Acceptance Criteria**:
- Sync badges display with correct state and color
- Badge colors match Figma design system
- Pending counter updates immediately when operation is queued
- Retry button successfully re-queues failed operations
- Badge updates to "Synchronized" after successful sync
- Counter shows "All synced" when 0 pending

---

### R4: Activity History Timeline

**Priority**: High  
**Type**: Functional  
**Status**: Backend Implemented, UI Missing

The system must display a chronological timeline of all activities performed on a report to provide audit trail and transparency.

**Sub-requirements**:

**R4.1**: The system must track these activity types:
- `create` - Report created
- `update` - Field value changed
- `status_change` - Status transitioned
- `sync` - Synchronized with server
- `conflict_resolution` - Merge conflict resolved
- `delete` - Report deleted (soft delete)
- `restore` - Deleted report restored

**R4.2**: Each activity entry must display:
- Activity type icon (color-coded)
- Action description
- User who performed the action
- Timestamp (relative, e.g., "2 hours ago")
- Specific field changes showing old ? new value

**R4.3**: The activity timeline must appear on the Report Details page as a dedicated "Activity" card/section.

**R4.4**: The timeline must show the most recent 20 activities by default with "Load More" for older entries.

**R4.5**: Activity icons must be color-coded:
- Green: create, sync, resolved
- Blue: update, status_change, assigned
- Amber: conflict_resolution, in_progress
- Red: delete, failed sync, rejected

**Rationale**: Complete activity history enables coordinators to understand report lifecycle, troubleshoot issues, and maintain accountability.

**Acceptance Criteria**:
- ActivityTimeline component renders on report details page
- All activity types display with correct icon and color
- Timestamps show relative time ("3 hours ago")
- Field changes show both old and new values
- "Load More" button fetches older activities
- Timeline scrolls independently within card

---

### R5: Full Synchronization Implementation

**Priority**: Critical  
**Type**: Functional  
**Status**: Placeholder Only (must be fully implemented)

The system must implement complete bidirectional synchronization with conflict detection, duplicate prevention, and reliable retry handling.

**Sub-requirements**:

**R5.1**: The backend must implement a SyncService that:
- Processes operation queues from clients
- Executes create/update/delete operations
- Detects version conflicts
- Prevents duplicate report creation
- Updates sync metadata
- Returns detailed sync results

**R5.2**: For each operation in a sync batch, the system must:
- Verify user authentication and authorization
- Check idempotency key to prevent duplicate processing
- Validate operation data against schema
- Execute database transaction atomically
- Increment version numbers on success
- Log activity to audit trail

**R5.3**: The system must detect conflicts when:
- Server version > client's last known server version
- Client attempts to update/delete an outdated record

**R5.4**: Conflict resolution strategy:
- **Server wins** by default (preserves coordinator changes)
- Return conflict details to client
- Client updates local copy with server version
- Client can re-queue operation if user confirms

**R5.5**: Duplicate prevention:
- Check idempotency key before creating report
- If operation already processed, return existing report ID without creating duplicate
- Idempotency keys must be unique per operation

**R5.6**: Sync response format:
```json
{
  "success": true,
  "data": {
    "syncId": "uuid",
    "processedCount": 5,
    "successCount": 4,
    "conflictCount": 1,
    "failureCount": 0,
    "results": [
      {
        "operationId": "uuid",
        "status": "success|conflict|failure",
        "reportId": "uuid",
        "serverVersion": 3,
        "conflict": {
          "serverData": {...},
          "clientData": {...}
        },
        "error": "error message if failed"
      }
    ]
  }
}
```

**Rationale**: Robust sync ensures no data loss, prevents duplicates, handles conflicts gracefully, and maintains data consistency across clients and server.

**Acceptance Criteria**:
- SyncService backend class fully implemented
- Processes all operation types (create, update, delete)
- Conflict detection works correctly based on versions
- Idempotency prevents duplicate reports on retry
- Sync response includes detailed results for each operation
- Sync metadata updated with new versions
- Activity logs record all sync events
- 100 operations sync in < 5 seconds

---

### R6: Automated Testing Suite

**Priority**: High  
**Type**: Non-Functional  
**Status**: Not Implemented

The system must include a comprehensive automated test suite covering critical functionality to ensure reliability and prevent regressions.

**Sub-requirements**:

**R6.1**: The test suite must cover these critical paths:
1. Offline report creation saves to IndexedDB
2. Operation queue enqueues operations correctly
3. Sync service processes queue when online
4. Status transitions validate per workflow rules
5. Conflict detection identifies version mismatches
6. Duplicate prevention works on retry
7. Activity logging records all changes

**R6.2**: Test framework and tools:
- Use Jest or Vitest for unit and integration tests
- Use React Testing Library for component tests
- Mock IndexedDB for offline storage tests
- Mock API calls for sync tests
- Use supertest for API endpoint tests

**R6.3**: Test organization structure:
```
frontend/src/__tests__/
  services/offline/
    OfflineDatabase.test.js
    OperationQueue.test.js
    PersistenceLayer.test.js
  components/
    CreateReportPage.test.jsx
    StatusWorkflow.test.jsx
    ActivityTimeline.test.jsx

backend/src/__tests__/
  services/
    SyncService.test.js
    ReportService.test.js
  routes/
    syncRoutes.test.js
    reportRoutes.test.js
```

**R6.4**: Test priority levels:
- **Priority 1 (Must Have)**: Sync, offline storage, status workflow, conflict detection
- **Priority 2 (Should Have)**: UI components, validation, error handling
- **Priority 3 (Nice to Have)**: Edge cases, formatting, styling

**R6.5**: Test coverage targets:
- Critical services: 80%+ coverage
- Business logic: 70%+ coverage
- UI components: 60%+ coverage

**Rationale**: Automated tests ensure functionality works as specified, catch regressions early, and enable confident refactoring.

**Acceptance Criteria**:
- Minimum 20 meaningful tests implemented
- All 7 critical paths have passing tests
- Tests run successfully in CI/CD pipeline
- Coverage report generated and meets targets
- Tests are maintainable and well-documented

---

## Non-Functional Requirements

### NFR1: Performance

**NFR1.1**: Sync operations must process 100 operations in less than 5 seconds.

**NFR1.2**: Activity timeline must load in less than 500ms.

**NFR1.3**: Offline operations must save to IndexedDB in less than 100ms.

**NFR1.4**: Report list pages must render in less than 1 second with up to 100 reports.

---

### NFR2: Reliability

**NFR2.1**: The system must not lose data during sync failures.

**NFR2.2**: Offline functionality must work gracefully when server is unavailable.

**NFR2.3**: Sync must automatically retry failed operations with exponential backoff.

**NFR2.4**: The system must recover gracefully from browser refresh or crash.

---

### NFR3: Usability

**NFR3.1**: Sync status must be immediately visible without user action.

**NFR3.2**: Activity timeline must be easy to scan and understand.

**NFR3.3**: Error messages must be clear and actionable.

**NFR3.4**: Category and status must use human-readable labels, not technical codes.

---

### NFR4: Security

**NFR4.1**: All sync operations must require valid authentication token.

**NFR4.2**: Role-based permissions must be enforced server-side for all status changes.

**NFR4.3**: Activity logs must be append-only and tamper-evident.

**NFR4.4**: Sync endpoint must validate all operation data against schema.

---

## User Stories

### US1: Create Categorized Report
**As a** field worker  
**I want to** categorize my report when creating it  
**So that** coordinators can easily filter and prioritize by infrastructure type

**Acceptance Criteria**:
- Category dropdown with icons appears on create form
- Category is required (cannot submit without it)
- Selected category is saved to database
- Category displays prominently in report list

---

### US2: Track Report Through Workflow
**As a** coordinator  
**I want to** see a report progress from submitted ? assigned ? in progress ? resolved  
**So that** I can track the lifecycle and status of field issues

**Acceptance Criteria**:
- Status can be changed through valid transitions
- Invalid transitions are prevented with clear error
- Status history is visible in activity timeline
- Status badges are color-coded

---

### US3: See Sync Status at a Glance
**As a** field worker  
**I want to** see which reports are pending sync  
**So that** I know my work is backed up to the server

**Acceptance Criteria**:
- Pending reports show yellow "Pending" badge
- Synced reports show green "Synchronized" badge
- Failed syncs show red "Failed" badge with retry option
- Pending counter shows in header/sidebar

---

### US4: View Complete Activity History
**As a** coordinator  
**I want to** see a complete history of changes to a report  
**So that** I can understand what happened and who did what

**Acceptance Criteria**:
- Activity timeline shows all changes chronologically
- Each entry shows user, timestamp, and action
- Field changes show old ? new values
- Timeline is easy to scan visually

---

### US5: Reliable Offline-to-Online Sync
**As a** field worker  
**I want to** create reports offline and have them sync automatically when I'm back online  
**So that** poor connectivity doesn't prevent me from reporting issues

**Acceptance Criteria**:
- Reports created offline save to local storage
- Reports automatically sync when network returns
- No duplicate reports created on retry
- Sync failures are reported with retry option
- Conflicts are detected and resolved

---

## Glossary

**Category**: Classification of infrastructure problem type (e.g., broken water point, safety concern)

**Status**: Current lifecycle stage of a report (draft, submitted, assigned, in_progress, resolved, rejected)

**Sync Status**: State of synchronization with server (pending, synchronized, failed)

**Activity**: Any action performed on a report (create, update, status change, sync, etc.)

**Operation Queue**: Local queue of pending changes waiting to sync with server

**Conflict**: Situation where client and server have different versions of the same report

**Idempotency Key**: Unique identifier ensuring an operation is processed only once

**Version Number**: Integer tracking revisions (local version, server version)

**Soft Delete**: Marking a report as deleted without actually removing data

---

**End of Requirements Document**
