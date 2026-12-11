# Status Workflow Documentation

## Overview
FieldTracks uses a structured status workflow to track field reports from creation to resolution.

## Status States

### 1. Draft
- **Color:** Gray (#9ca3af)
- **Description:** Report is being created but not yet submitted
- **User Action:** Field workers can save reports as drafts and continue editing
- **Next States:** Submitted

### 2. Submitted  
- **Color:** Blue (#3b82f6)
- **Description:** Report has been submitted and is awaiting coordinator review
- **User Action:** Automatically set when field worker submits a report
- **Next States:** Assigned, Rejected

### 3. Assigned
- **Color:** Purple (#8b5cf6)
- **Description:** Report has been assigned to a coordinator for handling
- **User Action:** Coordinator assigns the report to themselves or another coordinator
- **Next States:** In Progress, Rejected

### 4. In Progress
- **Color:** Orange (#f59e0b)
- **Description:** Report is actively being worked on by coordinator
- **User Action:** Coordinator marks report as in progress when they begin work
- **Next States:** Resolved, Rejected

### 5. Resolved
- **Color:** Green (#10b981)
- **Description:** Issue has been resolved and report is complete
- **User Action:** Coordinator marks report as resolved when work is complete
- **Next States:** (Terminal state - can be reopened by changing to previous status)

### 6. Rejected
- **Color:** Red (#ef4444)
- **Description:** Report was rejected (duplicate, invalid, out of scope, etc.)
- **User Action:** Coordinator can reject at any stage with reason
- **Next States:** (Terminal state - can be reopened by changing to previous status)

## Workflow Diagram

\\\
Draft → Submitted → Assigned → In Progress → Resolved
           ↓           ↓            ↓
        Rejected    Rejected    Rejected
\\\

## Role Permissions

### Field Workers
- Can create reports in **Draft** status
- Can submit reports (Draft → Submitted)
- Can view their own reports in any status
- Cannot change status after submission

### Coordinators
- Can view all reports
- Can assign reports (Submitted → Assigned)
- Can update status through workflow (Assigned → In Progress → Resolved)
- Can reject reports at any stage
- Full access to status changes

## Implementation Files

### Backend
- **backend/src/validators/index.js** - Status validation and allowed values

### Frontend
- **frontend/src/utils/statusHelpers.js** - Status colors, labels, and helper functions
- **frontend/src/pages/CreateReportPage.jsx** - Default status: draft
- **frontend/src/pages/EditReportPage.jsx** - Status dropdown for coordinators
- **frontend/src/pages/DashboardPage.jsx** - Stats cards for each status
- **frontend/src/pages/AllReportsPage.jsx** - Status badges in report list
- **frontend/src/pages/ReportDetailsPage.jsx** - Status display
- **frontend/src/pages/MyReportsPage.jsx** - Status badges in user reports
- **frontend/src/pages/AdminPage.jsx** - Admin dashboard with status breakdown

## Status Helper Functions

\\\javascript
import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';

// Get color for a status
const color = getStatusColor('in_progress'); // Returns: '#f59e0b'

// Get formatted label for display
const label = formatStatusForDisplay('in_progress'); // Returns: 'In Progress'
\\\

## Database Schema
Status field in reports table:
- **Type:** ENUM or VARCHAR
- **Values:** 'draft', 'submitted', 'assigned', 'in_progress', 'resolved', 'rejected'
- **Default:** 'draft'
- **Nullable:** No

## Testing Checklist
- [ ] Field worker can create draft report
- [ ] Field worker can submit draft report
- [ ] Coordinator can assign submitted report
- [ ] Coordinator can mark assigned report as in progress
- [ ] Coordinator can resolve in-progress report
- [ ] Coordinator can reject report at any stage
- [ ] Status colors display correctly in all views
- [ ] Dashboard stats calculate correctly for each status
- [ ] Status badges appear properly in report lists
- [ ] Invalid status values are rejected by backend

## Migration Notes
If migrating from old status values (open, closed):
1. Update database: map 'open' → 'submitted', 'closed' → 'resolved'
2. Run database migration script
3. Clear any cached data
4. Restart backend services

## Last Updated
December 11, 2024
