# Design Document

## FieldTracks React Frontend - Stage 4

## Overview

The FieldTracks React Frontend is a modern, role-based administrative application built with React 18, Vite, and React Router. The design follows a layered architecture with separation of concerns: presentational components, service layer for API communication, context-based state management for authentication, and a foundation for offline architecture through Dexie.js.

The application implements role-specific navigation (field workers, coordinators, admins) with strict route protection. Mobile-first responsive design ensures functionality across phone, tablet, and desktop devices. The architecture prepares for Stage 5 offline synchronization through a local database structure without implementing sync logic in Stage 4.

## Architecture

### Layered Architecture

```
┌─────────────────────────────────────────┐
│   React Components (UI Layer)           │
│   - Pages, Components, Layouts          │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│   Hooks & Context (State Management)    │
│   - AuthContext, Custom Hooks           │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│   Service Layer (Business Logic)        │
│   - API Services, Offline Service       │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│   Data Layer                            │
│   - Axios (Backend API)                 │
│   - Dexie.js (Local Database)           │
└─────────────────────────────────────────┘
```

### Directory Structure

```
frontend/src/
├── components/
│   ├── common/
│   │   ├── NavBar.jsx
│   │   ├── Sidebar.jsx
│   │   ├── LoadingSpinner.jsx
│   │   ├── ErrorBoundary.jsx
│   │   └── EmptyState.jsx
│   ├── auth/
│   │   ├── LoginForm.jsx
│   │   ├── RegisterForm.jsx
│   │   └── ProtectedRoute.jsx
│   ├── reports/
│   │   ├── ReportTable.jsx
│   │   ├── ReportCard.jsx
│   │   ├── ReportForm.jsx
│   │   ├── StatusBadge.jsx
│   │   └── ActivityLog.jsx
│   └── dashboard/
│       ├── DashboardCard.jsx
│       └── StatisticsPanel.jsx
├── pages/
│   ├── auth/
│   │   ├── LoginPage.jsx
│   │   └── RegisterPage.jsx
│   ├── dashboard/
│   │   ├── FieldWorkerDashboard.jsx
│   │   ├── CoordinatorDashboard.jsx
│   │   └── AdminDashboard.jsx
│   ├── reports/
│   │   ├── MyReportsPage.jsx
│   │   ├── AllReportsPage.jsx
│   │   ├── ReportDetailsPage.jsx
│   │   ├── CreateReportPage.jsx
│   │   └── EditReportPage.jsx
│   ├── activity/
│   │   └── ActivityHistoryPage.jsx
│   ├── sync/
│   │   └── SyncCenterPage.jsx
│   └── profile/
│       └── ProfilePage.jsx
├── context/
│   └── AuthContext.jsx
├── hooks/
│   ├── useAuth.js
│   ├── useReports.js
│   └── usePagination.js
├── services/
│   ├── apiService.js
│   ├── authService.js
│   ├── reportService.js
│   ├── offlineService.js
│   └── errorHandler.js
├── styles/
│   ├── global.css
│   ├── variables.css
│   ├── responsive.css
│   └── components.css
├── utils/
│   ├── formatters.js
│   ├── validators.js
│   ├── constants.js
│   └── axiosConfig.js
├── config/
│   └── routes.js
├── db/
│   └── database.js
└── App.jsx
```

## Components and Interfaces

### Component Library

The frontend uses modular, reusable React components organized by feature area. Each component follows single responsibility principle and accepts props for configuration.

#### Component Categories

1. **Layout Components**: NavBar, Sidebar - provide overall application shell
2. **Authentication Components**: LoginForm, RegisterForm, ProtectedRoute - handle auth flows
3. **Report Components**: ReportTable, ReportCard, ReportForm, StatusBadge, ActivityLog - report management
4. **Dashboard Components**: DashboardCard, StatisticsPanel - display metrics
5. **Common Components**: LoadingSpinner, ErrorBoundary, EmptyState - reusable utilities

### Component Interfaces

#### NavBar Props
```typescript
interface NavBarProps {
  onMenuClick?: () => void;        // Mobile menu toggle
}
```

#### Sidebar Props
```typescript
interface SidebarProps {
  isOpen: boolean;                 // Mobile visibility
  onClose: () => void;             // Mobile close handler
}
```

#### ProtectedRoute Props
```typescript
interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: 'field_worker' | 'coordinator' | 'admin';
  redirectTo?: string;
}
```

#### ReportTable Props
```typescript
interface ReportTableProps {
  reports: Report[];
  onRowClick: (reportId: string) => void;
  loading: boolean;
  isEmpty: boolean;
  onSearch: (term: string) => void;
  onFilter: (filters: FilterOptions) => void;
}
```

#### ReportForm Props
```typescript
interface ReportFormProps {
  initialData?: Report;
  onSubmit: (data: ReportFormData) => Promise<void>;
  loading: boolean;
  onCancel: () => void;
}
```

#### DashboardCard Props
```typescript
interface DashboardCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  color?: string;
  onClick?: () => void;
}
```

## Data Models

### Core Data Types

#### User
```typescript
interface User {
  id: string;
  email: string;
  name: string;
  role: 'field_worker' | 'coordinator' | 'admin';
  createdAt: Date;
  updatedAt: Date;
}
```

#### Report
```typescript
interface Report {
  id: string;
  title: string;
  description: string;
  location: string;
  severity: 'low' | 'medium' | 'high';
  status: 'pending' | 'in-progress' | 'resolved' | 'rejected';
  createdBy: string;              // User ID
  assignedTo?: string;             // User ID (optional)
  createdAt: Date;
  updatedAt: Date;
  attachments?: string[];          // File URLs
}
```

#### Activity
```typescript
interface Activity {
  id: string;
  reportId: string;
  userId: string;
  action: 'created' | 'updated' | 'status_changed' | 'deleted';
  details: Record<string, any>;    // Changed fields
  timestamp: Date;
}
```

#### AuthState
```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
}
```

#### FilterOptions
```typescript
interface FilterOptions {
  status?: string[];
  severity?: string[];
  dateRange?: { start: Date; end: Date };
  assignedTo?: string[];
}
```

### API Response Types

#### LoginResponse
```typescript
interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
}
```

#### ReportListResponse
```typescript
interface ReportListResponse {
  success: boolean;
  data: Report[];
  total: number;
}
```

#### ErrorResponse
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}
```

## Component Design

### 1. Authentication Components

#### LoginForm.jsx
- **Purpose**: Handles user login with email and password
- **Props**: None (uses AuthContext)
- **State**: Form data, loading state, error messages
- **Behavior**: 
  - Validates email and password format
  - Posts to backend `/api/v1/auth/login`
  - Stores JWT in localStorage
  - Redirects to role-specific dashboard on success

#### RegisterForm.jsx
- **Purpose**: Handles user registration with name, email, password
- **Props**: None (uses AuthContext)
- **State**: Form data, loading state, error messages, password confirmation
- **Behavior**:
  - Validates email format, password strength
  - Posts to backend `/api/v1/auth/register`
  - Stores JWT in localStorage
  - Redirects to dashboard on success

#### ProtectedRoute.jsx
- **Purpose**: Guards routes that require authentication and specific roles
- **Props**: `children`, `requiredRole` (optional), `redirectTo`
- **Behavior**:
  - Checks if user is authenticated (JWT in localStorage)
  - Checks if user has required role
  - Renders children if authorized
  - Redirects to login or dashboard if unauthorized

### 2. Layout Components

#### NavBar.jsx
- **Purpose**: Displays top navigation with user info and logout
- **Props**: None (uses AuthContext)
- **State**: None
- **Behavior**:
  - Shows user name and role
  - Mobile: Shows hamburger menu
  - Desktop: Shows profile dropdown
  - Logout button clears localStorage and redirects to login

#### Sidebar.jsx
- **Purpose**: Displays role-specific navigation menu
- **Props**: `isOpen` (mobile), `onClose` (mobile)
- **State**: None (uses AuthContext for role)
- **Behavior**:
  - Shows different menu items based on user role
  - Field Worker: Dashboard, My Reports, Create Report, Profile
  - Coordinator: Dashboard, All Reports, Activity History, Profile
  - Admin: Dashboard, All Reports, Activity History, Users, Settings, Profile
  - Mobile: Collapses to hamburger menu
  - Desktop: Persistent sidebar

### 3. Report Components

#### ReportTable.jsx
- **Purpose**: Displays reports in table format with search/filter
- **Props**: `reports` (array), `onRowClick` (function), `loading` (bool), `isEmpty` (bool)
- **State**: Search term, active filters
- **Behavior**:
  - Displays columns: ID, Title, Status, Severity, Location, Created Date, Created By
  - Filters reports based on search and selected filters
  - Shows loading skeleton while fetching
  - Shows empty state when no reports

#### ReportCard.jsx (Mobile)
- **Purpose**: Card-based report display for mobile
- **Props**: `report` (object), `onClick` (function)
- **State**: None
- **Behavior**:
  - Shows report summary with status badge
  - Touch-friendly sizing
  - Displays key information in readable format

#### ReportForm.jsx
- **Purpose**: Shared form for creating and editing reports
- **Props**: `initialData` (optional for edit), `onSubmit` (function), `loading` (bool)
- **State**: Form data, validation errors
- **Behavior**:
  - Fields: Title, Description, Location, Severity, Attachments
  - Real-time validation
  - Shows inline error messages
  - Cancel button returns to previous page
  - Submit button disabled until all required fields valid

#### StatusBadge.jsx
- **Purpose**: Displays status with color coding
- **Props**: `status` (string)
- **State**: None
- **Behavior**:
  - Pending: Yellow
  - In-Progress: Blue
  - Resolved: Green
  - Rejected: Red

#### ActivityLog.jsx
- **Purpose**: Displays activity history for a report
- **Props**: `reportId` (string), `activities` (array)
- **State**: None
- **Behavior**:
  - Shows chronological list of changes
  - Displays: User, Action, Timestamp, Details
  - Shows empty state if no activities

### 4. Dashboard Components

#### DashboardCard.jsx
- **Purpose**: Reusable statistics card
- **Props**: `title` (string), `value` (number/string), `icon` (component), `color` (string)
- **State**: None
- **Behavior**:
  - Displays metric with icon and value
  - Responsive sizing
  - Optional link to detailed view

#### StatisticsPanel.jsx
- **Purpose**: Groups multiple dashboard cards
- **Props**: `title` (string), `stats` (array of card objects)
- **State**: None
- **Behavior**:
  - Responsive grid layout
  - Cards stack on mobile
  - Cards in 2-4 column grid on desktop

### 5. Common Components

#### LoadingSpinner.jsx
- **Purpose**: Loading indicator
- **Props**: `size` (small/medium/large), `message` (optional)
- **State**: None

#### ErrorBoundary.jsx
- **Purpose**: Catches React errors and displays fallback UI
- **Props**: `children`
- **State**: `hasError`, `error`
- **Behavior**:
  - Displays error message
  - Provides reload button
  - Logs error to console in development

#### EmptyState.jsx
- **Purpose**: Displays empty state with action
- **Props**: `title`, `description`, `actionLabel`, `onAction`
- **State**: None

## Page Structure

### Authentication Pages
- **LoginPage**: Login form + link to register
- **RegisterPage**: Register form + link to login

### Dashboard Pages
- **FieldWorkerDashboard**: Shows personal report stats, quick create button
- **CoordinatorDashboard**: Shows all reports, team stats, pending approvals
- **AdminDashboard**: System-wide stats, user count, report breakdown

### Report Pages
- **MyReportsPage**: Table of user's reports with search/filter, mobile cards
- **AllReportsPage**: Table of all reports (Coordinator/Admin only)
- **ReportDetailsPage**: Full report view, activity log, edit/delete buttons
- **CreateReportPage**: Report form for creating new report
- **EditReportPage**: Report form pre-populated with existing report data

### System Pages
- **ActivityHistoryPage**: System-wide activity log with filters
- **SyncCenterPage**: Offline sync status (Stage 5 placeholder)
- **ProfilePage**: User profile, password change, settings

## State Management

### AuthContext
```javascript
{
  user: { id, email, name, role },
  token: string | null,
  loading: boolean,
  isAuthenticated: boolean,
  login: (email, password) => Promise,
  register: (name, email, password) => Promise,
  logout: () => void,
  refreshUser: () => Promise
}
```

### Custom Hooks
- **useAuth()**: Access AuthContext
- **useReports()**: Manage report list state and fetching
- **usePagination()**: Handle pagination logic
- **useLocalStorage()**: Persist form state

## Service Layer

### apiService.js
- **Purpose**: Configure Axios instance with interceptors
- **Functionality**:
  - Base URL: `http://localhost:3001/api/v1`
  - Interceptors to add JWT to headers
  - Interceptors to handle 401 responses (logout)
  - Error handling middleware

### authService.js
- **Purpose**: Authentication API calls
- **Methods**:
  - `login(email, password)`: POST `/auth/login`
  - `register(name, email, password)`: POST `/auth/register`
  - `getProfile()`: GET `/auth/profile`
  - `logout()`: Clear localStorage

### reportService.js
- **Purpose**: Report CRUD and listing
- **Methods**:
  - `createReport(data)`: POST `/reports`
  - `updateReport(id, data)`: PUT `/reports/:id`
  - `getReport(id)`: GET `/reports/:id`
  - `listReports(filters)`: GET `/reports`
  - `deleteReport(id)`: DELETE `/reports/:id`
  - `changeStatus(id, status)`: PUT `/reports/:id/status`
  - `getActivityLog(id)`: GET `/reports/:id/activity`

### offlineService.js
- **Purpose**: Local Dexie database management (Stage 4 structure only)
- **Methods**:
  - `initializeDatabase()`: Create tables
  - `saveReport(report)`: Store in local reports table
  - `getReports()`: Retrieve from local table
  - `addToSyncQueue(report)`: Queue for sync (Stage 5)
  - `recordConflict(conflict)`: Store conflict (Stage 5)

### errorHandler.js
- **Purpose**: Centralized error handling
- **Functionality**:
  - Formats backend errors to user-friendly messages
  - Logs errors appropriately
  - Triggers global error notifications

## Offline Architecture (Stage 4 Structure)

### Dexie Database Schema

```javascript
database.version(1).stores({
  reports: '++id, userId, status, createdAt',
  users: 'id, email',
  activity_logs: '++id, reportId, userId, createdAt',
  sync_queue: '++id, reportId, action, createdAt',
  conflict_records: '++id, reportId, createdAt'
});
```

### Offline Behavior in Stage 4
- Reports are stored locally when fetched/created but API remains source of truth
- Sync queue is populated but not processed (ready for Stage 5)
- Conflicts are recorded but not resolved (ready for Stage 5)
- All data retrieval prioritizes backend API

## Responsive Design

### Mobile First (< 768px)
- Full-screen components
- Stacked vertical layout
- Hamburger menu (Sidebar collapses)
- Card-based report display (ReportCard instead of ReportTable)
- Touch-friendly buttons (min 44x44px)
- Single column forms
- Modal takes full screen

### Tablet (768px - 1024px)
- Collapsible sidebar
- 2-column layout where appropriate
- Table displays with horizontal scroll
- Mixed card/table display

### Desktop (> 1024px)
- Persistent sidebar
- Multi-column layout
- Full table display
- 2-4 column dashboard grid

### CSS Breakpoints
```css
--mobile: 480px
--tablet: 768px
--laptop: 1024px
--desktop: 1280px
```

## Design System

### Colors
- **Primary**: #2563eb (Blue - actions, links)
- **Background**: #ffffff (White)
- **Surface**: #f9fafb (Light neutral)
- **Text**: #1f2937 (Dark navy - primary text)
- **Text Secondary**: #6b7280 (Gray - secondary text)
- **Status Colors**:
  - Pending: #eab308 (Yellow)
  - In-Progress: #3b82f6 (Blue)
  - Resolved: #10b981 (Green)
  - Rejected: #ef4444 (Red)

### Typography
- **Font**: Inter, Segoe UI, sans-serif
- **Headings**: Bold
- **Body**: Regular
- **Code**: Monospace

### Spacing
- **xs**: 4px
- **sm**: 8px
- **md**: 16px
- **lg**: 24px
- **xl**: 32px

### Components
- **Buttons**: Rounded 6px, padding 8-16px
- **Cards**: Rounded 8px, shadow on hover
- **Inputs**: Border 1px #d1d5db, rounded 6px
- **Tables**: Striped rows, hover highlight

## Error Handling Strategy

### API Errors
1. Network error: "Network connection failed. Please check your internet."
2. 401 Unauthorized: Logout user, redirect to login
3. 403 Forbidden: "You don't have permission to perform this action"
4. 404 Not Found: "Resource not found"
5. 500 Server Error: "Server error. Please try again later."
6. Timeout: "Request timed out. Please try again."

### Form Validation Errors
- Display inline below each field
- Highlight field with red border
- Show summary at top of form

### User Feedback
- Success messages: Green toast notification
- Error messages: Red toast notification
- Info messages: Blue toast notification
- Persist for 3-5 seconds

## Security Considerations

1. **JWT Storage**: Stored in localStorage (accessible to XSS - Stage 5 can use httpOnly cookies)
2. **CORS**: Configured on backend for http://localhost:5173
3. **Protected Routes**: Client-side checks (server-side is source of truth)
4. **Input Validation**: Both client-side (UX) and server-side (security)
5. **Sensitive Data**: Not stored locally without encryption

## Performance Optimization

1. **Code Splitting**: Lazy load pages with React.lazy()
2. **Memoization**: useCallback for event handlers, useMemo for computed values
3. **Image Optimization**: Compress before upload
4. **API Caching**: Cache report list for 30 seconds (can be invalidated on action)
5. **Database Indexing**: Dexie indexes on frequently filtered fields

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of the application—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Authentication State Persistence

For any valid JWT token stored in localStorage, when the application reloads, the AuthContext should restore the authenticated user session and the token should remain valid across page navigations.

**Validates: Requirements 1.4, 2.4**

### Property 2: Protected Route Access Control

For any protected route with a specified `requiredRole`, when an authenticated user with a different role attempts to access that route, the ProtectedRoute component should redirect to either the login page (if unauthenticated) or the dashboard (if wrong role).

**Validates: Requirements 2.2, 2.3**

### Property 3: Role-Specific Navigation Consistency

For any authenticated user, when logged in as a specific role, the displayed sidebar navigation should only show menu items that correspond to that role's permissions, and clicking any menu item should only navigate to pages permitted for that role.

**Validates: Requirements 2.4, 3.2, 4.2, 5.2**

### Property 4: Report Data Round Trip

For any report created through the form and submitted to the backend, when the application fetches the reports list or views that specific report, the retrieved data should match the submitted data (ID, title, description, location, status should be identical).

**Validates: Requirements 3.3, 3.4, 3.5, 4.4**

### Property 5: Search and Filter Consistency

For any search query or filter applied to a reports list, when the application filters the displayed reports, all visible reports should match the search term (in title, description, or location) and all applied filter criteria (status, severity, date range), and no matching reports should be hidden.

**Validates: Requirements 6.2, 6.3, 6.4**

### Property 6: Form Validation Completeness

For any report form with invalid data (empty required fields or values exceeding length limits), when the user attempts to submit, the application should display error messages for every invalid field and prevent submission until all errors are resolved.

**Validates: Requirements 7.1, 7.2, 7.3, 7.6**

### Property 7: Error Message User-Friendliness

For any API error response from the backend, when the error is displayed to the user, the message should be non-technical and actionable (not a stack trace), and should guide the user on what to do next (e.g., "Retry," "Check connection," "Contact support").

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 8: Mobile Responsive Layout

For any screen size from 320px to 1920px width, when the application renders, the layout should remain usable and readable: forms should not overflow, buttons should be clickable, tables should adapt to card or horizontal scroll view, and no content should be cut off.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**

### Property 9: Activity Log Chronological Order

For any report with activity history, when the application fetches and displays the activity log, all activities should be displayed in chronological order (oldest first or newest first, consistently), and all recorded actions (create, update, status change) should be present.

**Validates: Requirements 3.7, 4.6**

### Property 10: Local Database Schema Integrity

For any report stored in the local Dexie database, when the application initializes, the database schema should include all required tables (reports, users, activity_logs, sync_queue, conflict_records) with correct field definitions, and no existing data should be lost on subsequent initializations.

**Validates: Requirements 11.1, 11.2**

## Testing Strategy

### Unit Test Coverage

**Component Tests**:
- LoginForm: Valid/invalid credentials, submission, error display
- RegisterForm: Validation, password matching, submission
- ReportForm: Field validation, submission, cancel behavior
- ReportTable: Rendering, search, filter, empty state
- StatusBadge: Correct color for each status
- ProtectedRoute: Access control based on role

**Service Tests**:
- authService: Login, register, profile fetch, logout
- reportService: CRUD operations, activity log fetch
- offlineService: Database operations, schema creation
- errorHandler: Error formatting, message generation

**Hook Tests**:
- useAuth: Authentication state, login/logout
- useReports: Report list fetching, caching
- usePagination: Page state, navigation

### Integration Tests

- Login → Redirect to dashboard
- Create report → Display in reports list
- Edit report → Update reflected in list and details
- Filter reports → Correct results displayed
- Role-based access: Coordinator cannot access admin pages
- Logout → Return to login with cleared state

### E2E Test Scenarios

1. **User Registration & Login Flow**
   - Register new user
   - Log out
   - Log back in with new credentials
   - Verify session persistence

2. **Report Creation Workflow** (Field Worker)
   - Create report with valid data
   - Verify report appears in My Reports
   - Edit report
   - View report details with activity log

3. **Report Management Workflow** (Coordinator)
   - View all reports from all workers
   - Change report status
   - View activity history
   - Delete report (with confirmation)

4. **Dashboard Access Control**
   - Field worker access to field worker dashboard only
   - Coordinator access to coordinator dashboard
   - Admin access to all pages

5. **Search and Filter**
   - Search by report title
   - Filter by status and severity
   - Verify results are accurate

### Manual Testing Checklist

- [ ] Mobile responsiveness: Phone, tablet, desktop views
- [ ] Form submission and validation
- [ ] Authentication flows
- [ ] Permission-based UI elements hidden/shown correctly
- [ ] Error messages display properly
- [ ] Loading states visible during API calls
- [ ] Empty states shown when appropriate
- [ ] Browser back/forward navigation works correctly
- [ ] Local storage persists JWT correctly
- [ ] Dexie database creates tables on initialization



