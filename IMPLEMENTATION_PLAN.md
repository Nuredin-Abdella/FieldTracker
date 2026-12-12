# FieldTracks Implementation Plan - Requirements Alignment

## Current State Analysis

### ? Already Implemented
1. **Offline Storage**: IndexedDB via Dexie.js with PersistenceLayer
2. **Operation Queue**: Queues create/update/delete operations
3. **Network Monitoring**: Detects online/offline status
4. **Draft Management**: Saves incomplete reports
5. **User Authentication**: JWT-based with roles (field_worker, coordinator, admin)
6. **Backend API**: Express with PostgreSQL
7. **Sync Metadata**: Tracks versions and sync status
8. **Activity Logs**: Records all report changes

### ? Missing/Incomplete Functionality

#### 1. Report Creation - Missing Category Field
- **Current**: Title, description, location, priority, status
- **Required**: Add category field for infrastructure type
- **Action**: Add category selector to CreateReportPage

#### 2. Status Workflow - Needs Proper States
- **Current**: open, in_progress, resolved, duplicate, invalid
- **Required**: draft, submitted, assigned, in_progress, resolved, rejected
- **Action**: Update database schema, backend validation, UI

#### 3. Sync State Visualization - Not Visible
- **Current**: Sync status tracked internally
- **Required**: Show "Pending", "Synchronized", "Failed" clearly
- **Action**: Add sync badges to report lists and details

####  Activity History - Not Displayed
- **Current**: Backend tracks all changes
- **Required**: UI component showing timeline of changes
- **Action**: Create ActivityTimeline component on report details

#### 5. Testing - Missing
- **Current**: No automated tests
- **Required**: Test suite for critical functionality
- **Action**: Add Jest/Vitest tests for sync, offline, status transitions

#### 6. Sync Implementation - Incomplete
- **Current**: Placeholder sync endpoint
- **Required**: Full bidirectional sync with conflict resolution
- **Action**: Implement SyncService backend

## Implementation Priority

### Phase 1: Core Functionality (High Priority)
1. Add category field to reports
2. Fix status workflow (draft?submitted?assigned?in_progress?resolved+rejected)
3. Implement full sync service backend
4. Display sync status badges in UI
5. Show activity history timeline

### Phase 2: Polish & Testing (Medium Priority)
6. Add conflict resolution UI
7. Implement automated tests
8. Add error handling and retry logic
9. Improve offline indicators

### Phase 3: Documentation (Low Priority)
10. Document sync strategy
11. Add API documentation
12. Create user guide

## Detailed Tasks

### Task 1: Add Category Field
**Files**: CreateReportPage.jsx, EditReportPage.jsx, ReportDetailsPage.jsx, database schema
**Changes**:
- Add category dropdown (broken_water_point, damaged_equipment, service_interruption, safety_concern, maintenance_required)
- Update database migration
- Update backend validation
- Update UI components

### Task 2: Fix Status Workflow
**Files**: Backend (ReportService.js, migrations), Frontend (status helpers, UI)
**Changes**:
- Replace "open" with "submitted"
- Add "draft" and "assigned" states
- Replace "invalid" with "rejected"
- Update transition validation
- Update UI badges and colors

### Task 3: Implement Full Sync Service
**Files**: backend/services/SyncService.js, syncRoutes.js
**Changes**:
- Process operation queue batches
- Handle create/update/delete operations
- Detect conflicts (version mismatch)
- Return sync results
- Update sync metadata

### Task 4: Sync Status Visualization
**Files**: AllReportsPage.jsx, MyReportsPage.jsx, DashboardPage.jsx, AdminDashboardPage.jsx
**Changes**:
- Add sync status badges: Pending (yellow), Synchronized (green), Failed (red)
- Show pending operation count
- Add "Retry Sync" button for failed
- Update report cards/rows

### Task 5: Activity History Display
**Files**: ReportDetailsPage.jsx, new ActivityTimeline.jsx component
**Changes**:
- Fetch activity logs from backend
- Display timeline with icons and timestamps
- Show: created, updated, status_change, sync, conflict_resolution
- Color-code by action type

### Task 6: Testing
**Files**: New test files in __tests__ directories
**Tests**:
- Offline report creation saves to IndexedDB
- Operation queue enqueues operations
- Sync processes queue when online
- Status transitions validate correctly
- Conflict detection works
- No duplicate reports created

## Success Criteria

? Users can create reports with category, description, location, priority
? Reports save offline and persist after refresh
? Pending reports show "Pending" badge
? Reports sync automatically when online
? Synced reports show "Synchronized" badge
? Failed syncs show "Failed" badge with retry option
? Status workflow: draft?submitted?assigned?in_progress?resolved (+ rejected)
? Invalid transitions are rejected
? Activity history shows all changes with timestamps
? No duplicate reports created during sync retry
? Automated tests cover critical paths
? Documentation explains sync strategy

## Timeline Estimate

- Phase 1: 4-6 hours (core functionality)
- Phase 2: 3-4 hours (testing & polish)
- Phase 3: 1-2 hours (documentation)
- **Total**: 8-12 hours

## Risk Mitigation

1. **Database migrations**: Test thoroughly before applying
2. **Sync conflicts**: Implement server-wins strategy first, then enhance
3. **Breaking changes**: Version API endpoints if needed
4. **Testing**: Focus on critical paths first (create, sync, status change)

---
**Next Step**: Start with Phase 1, Task 1 (Add category field)
