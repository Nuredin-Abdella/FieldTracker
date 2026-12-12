# Tasks

**Project**: FieldTracks Core Functionality Enhancement  
**Based on**: requirements.md v1.0  
**Status**: Not Started

## Task 1: Database Schema Updates for Status and Category

**Requirement**: R1 (Category), R2 (Status Workflow)  
**Priority**: High  
**Estimated Time**: 1 hour

Create and execute database migration to update status enum and add category constraints.

**Sub-tasks**:
- Create migration file `010_update_status_and_category.sql`
- Update status enum to include: draft, submitted, assigned, in_progress, resolved, rejected
- Add category constraint with valid values
- Make category field NOT NULL
- Test migration on development database
- Document rollback procedure

**Acceptance Criteria**:
- Migration executes without errors
- Status values match new workflow
- Category constraint enforces valid values
- Existing data migrates correctly

**Files to Create/Modify**:
- `database/migrations/010_update_status_and_category.sql`
- `DATABASE_SCHEMA.md` (update documentation)

---

## Task 2: Update Backend Status Validation

**Requirement**: R2 (Status Workflow)  
**Priority**: High  
**Estimated Time**: 2 hours

Implement status transition validation in backend services.

**Sub-tasks**:
- Update `ReportService.js` with new status values
- Implement `validateStatusTransition()` method
- Define valid transition map
- Add role-based transition permissions
- Update error messages for invalid transitions
- Add unit tests for transition validation

**Acceptance Criteria**:
- Valid transitions succeed
- Invalid transitions return 400 error with explanation
- Role permissions enforced correctly
- Tests cover all transition scenarios

**Files to Create/Modify**:
- `backend/src/services/ReportService.js`
- `backend/src/utils/statusHelpers.js` (create)
- `backend/src/__tests__/services/ReportService.test.js` (create)

---

## Task 3: Add Category Field to Frontend Forms

**Requirement**: R1 (Category Classification)  
**Priority**: High  
**Estimated Time**: 2 hours

Add category selector to report create and edit forms.

**Sub-tasks**:
- Create category icon mapping helper
- Add category dropdown to CreateReportPage
- Add category dropdown to EditReportPage
- Make category field required with validation
- Add category display to form submission
- Style category selector with icons
- Update form state management

**Acceptance Criteria**:
- Category dropdown appears with 5 options
- Each option shows appropriate icon
- Form validation requires category
- Selected category is included in report data
- Category persists across form edits

**Files to Create/Modify**:
- `frontend/src/pages/CreateReportPage.jsx`
- `frontend/src/pages/EditReportPage.jsx`
- `frontend/src/utils/categoryHelpers.js` (create)

---

## Task 4: Display Category in Report Views

**Requirement**: R1 (Category Classification)  
**Priority**: Medium  
**Estimated Time**: 1.5 hours

Show category field in all report display components.

**Sub-tasks**:
- Add category badge to AllReportsPage list items
- Add category display to ReportDetailsPage
- Add category to My ReportsPage
- Add category to DashboardPage recent reports
- Add category to AdminDashboardPage table
- Create reusable CategoryBadge component
- Add category icon and color coding

**Acceptance Criteria**:
- Category displays in all report views
- CategoryBadge component is reusable
- Icons and colors are consistent
- Category is prominently visible

**Files to Create/Modify**:
- `frontend/src/components/CategoryBadge.jsx` (create)
- `frontend/src/pages/AllReportsPage.jsx`
- `frontend/src/pages/ReportDetailsPage.jsx`
- `frontend/src/pages/MyReportsPage.jsx`
- `frontend/src/pages/DashboardPage.jsx`
- `frontend/src/pages/admin/AdminDashboardPage.jsx`

---

## Task 5: Add Category Filter to Report Lists

**Requirement**: R1.4 (Category Filtering)  
**Priority**: Medium  
**Estimated Time**: 1 hour

Implement category filtering in report list pages.

**Sub-tasks**:
- Add category filter dropdown to AllReportsPage
- Add category filter to AdminDashboardPage
- Implement filter logic in frontend
- Update API calls to include category filter
- Ensure filter works with other filters
- Persist filter selection in URL params

**Acceptance Criteria**:
- Category filter dropdown works
- Filtering updates report list immediately
- Filter persists on page refresh
- Works with status and priority filters
- "All categories" option shows all reports

**Files to Create/Modify**:
- `frontend/src/pages/AllReportsPage.jsx`
- `frontend/src/pages/admin/AdminDashboardPage.jsx`
- `backend/src/repositories/ReportRepository.js`

---

## Task 6: Update Status Helpers and Display

**Requirement**: R2 (Status Workflow)  
**Priority**: High  
**Estimated Time**: 1.5 hours

Update status display utilities and UI components for new workflow.

**Sub-tasks**:
- Update `statusHelpers.js` with new statuses
- Update status color mapping
- Update status badge components across UI
- Add status icons for each state
- Update status selectors/dropdowns
- Replace "open" with "submitted" everywhere
- Add "draft" and "assigned" states

**Acceptance Criteria**:
- All 6 status states display correctly
- Status colors match design:
  - Draft: Gray
  - Submitted: Blue  
  - Assigned: Purple
  - In Progress: Amber
  - Resolved: Green
  - Rejected: Red
- Status labels are user-friendly

**Files to Create/Modify**:
- `frontend/src/utils/statusHelpers.js`
- All pages displaying status badges

---

## Task 7: Implement Full Sync Service Backend

**Requirement**: R5 (Full Synchronization)  
**Priority**: Critical  
**Estimated Time**: 4 hours

Build complete bidirectional sync service with conflict detection.

**Sub-tasks**:
- Create `SyncService.js` class
- Implement `processOperations()` method
- Implement `processCreate()` method
- Implement `processUpdate()` method  
- Implement `processDelete()` method
- Add conflict detection logic
- Add idempotency key checking
- Prevent duplicate report creation
- Update sync metadata after operations
- Log activities for each operation
- Return structured sync results
- Add comprehensive error handling

**Acceptance Criteria**:
- Processes batches of operations
- Creates reports without duplicates
- Updates reports with version checking
- Deletes reports safely
- Detects conflicts correctly
- Returns detailed results
- Idempotency keys prevent re-processing
- 100 operations process in < 5 seconds

**Files to Create/Modify**:
- `backend/src/services/SyncService.js` (create)
- `backend/src/routes/syncRoutes.js` (update)
- `backend/src/repositories/SyncMetadataRepository.js` (create)

---

## Task 8: Create Sync Status Badge Component

**Requirement**: R3 (Sync Status Visualization)  
**Priority**: High  
**Estimated Time**: 1 hour

Create reusable component to display sync status.

**Sub-tasks**:
- Create SyncStatusBadge component
- Add icons for each sync state
- Implement color coding:
  - Pending: Yellow with Clock icon
  - Synchronized: Green with Checkmark
  - Failed: Red with Alert icon
- Add tooltip with additional info
- Make badge compact and clear
- Handle all sync status values

**Acceptance Criteria**:
- Badge displays correct sync state
- Colors match design system
- Icons are appropriate
- Tooltip shows helpful details
- Component is reusable

**Files to Create/Modify**:
- `frontend/src/components/SyncStatusBadge.jsx` (create)

---

## Task 9: Add Sync Badges to Report Views

**Requirement**: R3 (Sync Status Visualization)  
**Priority**: High  
**Estimated Time**: 1.5 hours

Display sync status badges in all report lists.

**Sub-tasks**:
- Add SyncStatusBadge to AllReportsPage
- Add SyncStatusBadge to MyReportsPage
- Add SyncStatusBadge to DashboardPage
- Add SyncStatusBadge to AdminDashboardPage
- Ensure badges update after sync
- Add "Retry Sync" button for failed
- Handle badge click interactions

**Acceptance Criteria**:
- Sync badges appear in all report lists
- Badges show correct state
- Failed syncs show retry button
- Badges update without page refresh
- Visual layout remains clean

**Files to Create/Modify**:
- `frontend/src/pages/AllReportsPage.jsx`
- `frontend/src/pages/MyReportsPage.jsx`
- `frontend/src/pages/DashboardPage.jsx`
- `frontend/src/pages/admin/AdminDashboardPage.jsx`

---

## Task 10: Add Pending Operations Counter

**Requirement**: R3.3 (Pending Counter)  
**Priority**: Medium  
**Estimated Time**: 1 hour

Display count of pending sync operations in UI.

**Sub-tasks**:
- Add pending counter to Layout sidebar
- Add pending counter to AdminLayout
- Use OfflineContext pendingOperationCount
- Show "All synced" when count is 0
- Update counter in real-time
- Add sync progress indicator
- Make counter clickable to show details

**Acceptance Criteria**:
- Counter displays pending operation count
- Shows "All synced" when 0
- Updates immediately when operation queued
- Updates after successful sync
- Counter is visible but unobtrusive

**Files to Create/Modify**:
- `frontend/src/components/Layout.jsx`
- `frontend/src/components/admin/AdminLayout.jsx`
- `frontend/src/components/SyncStatusIndicator.jsx` (create)

---

## Task 11: Create Activity Timeline Component

**Requirement**: R4 (Activity History)  
**Priority**: High  
**Estimated Time**: 3 hours

Build component to display report activity history.

**Sub-tasks**:
- Create ActivityTimeline component
- Fetch activity logs from API
- Display activities in chronological order
- Add icon for each activity type
- Color-code icons appropriately:
  - Green: create, sync, resolved
  - Blue: update, status_change, assigned
  - Amber: conflict, in_progress
  - Red: delete, failed, rejected
- Format timestamps relatively
- Show field changes (old ? new)
- Add "Load More" pagination
- Handle empty state
- Add loading state

**Acceptance Criteria**:
- Timeline displays all activities
- Icons and colors match activity type
- Timestamps show "2 hours ago" format
- Field changes show old and new values
- "Load More" loads older entries
- Component is scrollable

**Files to Create/Modify**:
- `frontend/src/components/ActivityTimeline.jsx` (create)
- `frontend/src/utils/activityHelpers.js` (create)

---

## Task 12: Add Activity Timeline to Report Details

**Requirement**: R4 (Activity History Display)  
**Priority**: High  
**Estimated Time**: 1 hour

Integrate activity timeline into report details page.

**Sub-tasks**:
- Add ActivityTimeline to ReportDetailsPage
- Create "Activity" card section
- Fetch activities for current report
- Handle activity refresh after changes
- Position timeline appropriately
- Ensure timeline doesn't clutter page
- Add expand/collapse functionality

**Acceptance Criteria**:
- Activity timeline displays on report details
- Timeline shows most recent activities
- Timeline updates after report changes
- Layout is clean and organized
- Timeline is easy to scan

**Files to Create/Modify**:
- `frontend/src/pages/ReportDetailsPage.jsx`

---

## Task 13: Implement Activity Log API Endpoint

**Requirement**: R4 (Activity History)  
**Priority**: High  
**Estimated Time**: 1 hour

Create backend endpoint to fetch activity logs.

**Sub-tasks**:
- Add GET `/api/reports/:id/activity` endpoint
- Implement pagination (limit, offset)
- Format activity response
- Include user information
- Add permission checks
- Order by timestamp descending
- Add caching headers

**Acceptance Criteria**:
- Endpoint returns activity logs
- Includes user who performed action
- Timestamps included
- Field changes included
- Pagination works correctly
- Only authorized users can access

**Files to Create/Modify**:
- `backend/src/routes/reportRoutes.js`
- `backend/src/repositories/ActivityLogRepository.js`

---

## Task 14: Implement Frontend Sync Trigger

**Requirement**: R5 (Synchronization)  
**Priority**: High  
**Estimated Time**: 2 hours

Implement automatic sync when network returns.

**Sub-tasks**:
- Listen for online event in OfflineContext
- Trigger sync when network available
- Batch operations for sync
- Call backend sync endpoint
- Process sync results
- Update local records with server data
- Handle conflicts returned
- Update sync status badges
- Show sync progress/success notification
- Implement exponential backoff for failures

**Acceptance Criteria**:
- Sync triggers automatically when online
- Operations sent in batches
- Sync results processed correctly
- Local data updated with server versions
- Conflicts handled appropriately
- Failed syncs retry with backoff
- User sees sync progress

**Files to Create/Modify**:
- `frontend/src/services/SyncService.js` (create)
- `frontend/src/context/OfflineContext.jsx`

---

## Task 15: Handle Sync Conflicts in UI

**Requirement**: R5.4 (Conflict Resolution)  
**Priority**: Medium  
**Estimated Time**: 2 hours

Display and resolve sync conflicts.

**Sub-tasks**:
- Detect conflicts in sync response
- Show conflict notification to user
- Create ConflictResolutionModal component
- Display server version vs client version
- Allow user to choose resolution
- Implement "Server Wins" default
- Update local data with resolution
- Re-queue operation if user chooses client version
- Log conflict resolution activity

**Acceptance Criteria**:
- Conflicts are detected
- User is notified of conflicts
- Server version shown clearly
- Client version shown clearly
- User can choose resolution
- Chosen resolution is applied
- Activity log records resolution

**Files to Create/Modify**:
- `frontend/src/components/ConflictResolutionModal.jsx` (create)
- `frontend/src/services/SyncService.js`

---

## Task 16: Implement Retry Failed Sync

**Requirement**: R3.4 (Retry Failed Sync)  
**Priority**: Medium  
**Estimated Time**: 1 hour

Add ability to retry failed sync operations.

**Sub-tasks**:
- Add "Retry Sync" button to failed reports
- Implement retry handler
- Re-queue failed operation
- Clear failure status
- Trigger immediate sync attempt
- Show retry in progress
- Update status after retry
- Limit retry attempts
- Show final failure message

**Acceptance Criteria**:
- Retry button appears on failed syncs
- Clicking retry re-queues operation
- Sync attempts immediately
- Status updates based on result
- Maximum retry limit enforced
- User feedback is clear

**Files to Create/Modify**:
- `frontend/src/components/SyncStatusBadge.jsx`
- `frontend/src/services/SyncService.js`

---

## Task 17: Unit Tests for Offline Services

**Requirement**: R6 (Automated Testing)  
**Priority**: High  
**Estimated Time**: 3 hours

Write tests for critical offline functionality.

**Sub-tasks**:
- Test OfflineDatabase initialization
- Test report creation in IndexedDB
- Test operation queue enqueue
- Test operation queue dequeue
- Test sync metadata management
- Test draft manager functions
- Mock IndexedDB for tests
- Test network status monitoring
- Test persistence layer CRUD

**Acceptance Criteria**:
- 10+ tests for offline services
- All tests pass consistently
- IndexedDB properly mocked
- Tests are independent
- Tests cover happy path and errors

**Files to Create/Modify**:
- `frontend/src/__tests__/services/offline/OfflineDatabase.test.js`
- `frontend/src/__tests__/services/offline/OperationQueue.test.js`
- `frontend/src/__tests__/services/offline/PersistenceLayer.test.js`
- `frontend/src/__tests__/services/offline/SyncMetadataManager.test.js`

---

## Task 18: Unit Tests for Sync Service

**Requirement**: R6 (Automated Testing)  
**Priority**: High  
**Estimated Time**: 2 hours

Write tests for sync service backend.

**Sub-tasks**:
- Test operation processing
- Test create operation handling
- Test update operation handling
- Test delete operation handling
- Test conflict detection
- Test idempotency key checking
- Test duplicate prevention
- Test version incrementing
- Mock database for tests

**Acceptance Criteria**:
- 8+ tests for sync service
- All operation types tested
- Conflict detection tested
- Idempotency tested
- No duplicate creation tested
- Tests are maintainable

**Files to Create/Modify**:
- `backend/src/__tests__/services/SyncService.test.js`
- `backend/src/__tests__/services/ReportService.test.js`

---

## Task 19: Integration Tests for Sync Flow

**Requirement**: R6 (Automated Testing)  
**Priority**: Medium  
**Estimated Time**: 2 hours

Write end-to-end tests for sync workflow.

**Sub-tasks**:
- Test offline report creation ? sync ? server storage
- Test update offline ? sync ? conflict detection
- Test delete offline ? sync ? soft delete
- Test network transition scenarios
- Test retry after failure
- Test batch sync of multiple operations
- Mock API endpoints
- Test activity logging

**Acceptance Criteria**:
- 5+ integration tests
- Full sync flow tested
- Network transitions tested
- Retry logic tested
- Tests are reliable

**Files to Create/Modify**:
- `frontend/src/__tests__/integration/SyncFlow.test.js`

---

## Task 20: Component Tests for UI Changes

**Requirement**: R6 (Automated Testing)  
**Priority**: Medium  
**Estimated Time**: 2 hours

Write tests for new and updated UI components.

**Sub-tasks**:
- Test CreateReportPage category field
- Test StatusWorkflow transitions
- Test ActivityTimeline rendering
- Test SyncStatusBadge display
- Test CategoryBadge display
- Test ConflictResolutionModal
- Use React Testing Library
- Mock API calls
- Test user interactions

**Acceptance Criteria**:
- 8+ component tests
- All new components tested
- User interactions tested
- Tests are readable

**Files to Create/Modify**:
- `frontend/src/__tests__/components/ActivityTimeline.test.jsx`
- `frontend/src/__tests__/components/SyncStatusBadge.test.jsx`
- `frontend/src/__tests__/components/CategoryBadge.test.jsx`
- `frontend/src/__tests__/pages/CreateReportPage.test.jsx`

---

## Task 21: Create Sync Strategy Documentation

**Requirement**: Documentation  
**Priority**: Low  
**Estimated Time**: 2 hours

Document the synchronization architecture and strategy.

**Sub-tasks**:
- Create SYNC_STRATEGY.md document
- Explain offline-first architecture
- Document operation queue design
- Describe conflict detection algorithm
- Show sync flow sequence diagrams
- Document retry strategy
- Explain idempotency approach
- Document version numbering
- Add troubleshooting guide

**Acceptance Criteria**:
- Complete sync strategy documented
- Architecture explained clearly
- Diagrams included
- Edge cases documented
- Troubleshooting steps provided

**Files to Create/Modify**:
- `SYNC_STRATEGY.md` (create)

---

## Task 22: Create API Documentation

**Requirement**: Documentation  
**Priority**: Low  
**Estimated Time**: 1.5 hours

Document API endpoints with examples.

**Sub-tasks**:
- Document sync endpoint
- Document activity log endpoint
- Document status change endpoint
- Include request/response examples
- Document error codes
- Add authentication requirements
- Document rate limits
- Create OpenAPI/Swagger spec

**Acceptance Criteria**:
- All endpoints documented
- Examples provided
- Error codes explained
- Authentication documented
- Swagger spec created

**Files to Create/Modify**:
- `API_DOCUMENTATION.md` (create)
- `backend/swagger.json` (create)

---

## Task 23: Performance Testing and Optimization

**Requirement**: NFR1 (Performance)  
**Priority**: Medium  
**Estimated Time**: 2 hours

Test and optimize performance of critical paths.

**Sub-tasks**:
- Benchmark sync with 100 operations
- Optimize slow database queries
- Add database indexes if needed
- Test activity timeline load time
- Optimize offline save performance
- Profile frontend rendering
- Add performance monitoring
- Document performance results

**Acceptance Criteria**:
- Sync 100 ops in < 5 seconds
- Activity timeline loads in < 500ms
- Offline save takes < 100ms
- Report lists render in < 1 second
- Performance metrics documented

**Files to Create/Modify**:
- Performance test scripts
- `PERFORMANCE_RESULTS.md` (create)

---

## Task 24: Error Handling and User Feedback

**Requirement**: NFR3 (Usability)  
**Priority**: Medium  
**Estimated Time**: 1.5 hours

Improve error messages and user feedback.

**Sub-tasks**:
- Add toast notifications for sync events
- Improve error messages clarity
- Add helpful error recovery suggestions
- Show sync progress indicators
- Add success confirmations
- Implement error logging
- Create user-friendly error pages
- Add offline mode banner

**Acceptance Criteria**:
- Sync events show notifications
- Errors are actionable
- Progress is visible
- Success is confirmed
- Offline mode is obvious

**Files to Create/Modify**:
- `frontend/src/components/Toast.jsx` (create)
- `frontend/src/components/OfflineBanner.jsx` (create)
- Error pages

---

## Task 25: Final Integration and Testing

**Requirement**: All  
**Priority**: Critical  
**Estimated Time**: 2 hours

Integrate all features and perform end-to-end testing.

**Sub-tasks**:
- Run full test suite
- Test complete user workflows
- Test offline ? online scenarios
- Test multi-device scenarios
- Verify all acceptance criteria
- Fix any integration bugs
- Update documentation
- Prepare deployment

**Acceptance Criteria**:
- All tests pass
- All features work together
- No critical bugs
- Documentation complete
- Ready for deployment

**Files to Review**:
- All modified files
- Test suite
- Documentation

---

## Summary

**Total Tasks**: 25  
**Estimated Total Time**: 45-50 hours  
**Phases**:
- Phase 1 (Tasks 1-16): Core Functionality - 28 hours
- Phase 2 (Tasks 17-20): Testing - 9 hours
- Phase 3 (Tasks 21-22): Documentation - 3.5 hours
- Phase 4 (Tasks 23-25): Polish & Integration - 5.5 hours

**Dependencies**:
- Task 2 depends on Task 1 (database changes first)
- Task 3-6 can run in parallel
- Task 7 must complete before Task 14
- Task 8 must complete before Task 9
- Task 11 must complete before Task 12
- Testing tasks (17-20) depend on feature completion
- Documentation tasks (21-22) depend on feature completion

**Risk Areas**:
- Sync service complexity (Task 7)
- Conflict resolution UI/UX (Task 15)
- Performance optimization (Task 23)
- Integration testing (Task 25)

---

**End of Tasks Document**
