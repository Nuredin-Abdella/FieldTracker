# Frontend Component Implementation - Quick Reference

## 🎯 Ready to Render: CategoryBadge & SyncStatusBadge

### CategoryBadge Usage Examples

**In Report List Item:**
```jsx
<div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
  <div>{report.title}</div>
  {report.category && <CategoryBadge category={report.category} size="small" />}
</div>
```

**In Report Details:**
```jsx
<div>
  {report.category && <CategoryBadge category={report.category} size="default" />}
</div>
```

**Admin Table Cell:**
```jsx
<td>{report.category && <CategoryBadge category={report.category} size="small" />}</td>
```

### SyncStatusBadge Usage Examples

**Basic Usage:**
```jsx
<SyncStatusBadge syncStatus={report.syncStatus || 'synced'} />
```

**With Retry:**
```jsx
<SyncStatusBadge 
  syncStatus={report.syncStatus} 
  showRetryButton={report.syncStatus === 'failed'}
  onRetry={async () => {
    await api.post(`/sync`, { operations: [/* retry operation */] });
    // Refresh report
  }}
/>
```

**In Report Row:**
```jsx
<div style={{ display: 'flex', gap: spacing.md, alignItems: 'center' }}>
  {report.priority === 'high' && <HighPriorityBadge />}
  <StatusBadge status={report.status} />
  <SyncStatusBadge syncStatus={report.syncStatus} />
</div>
```

### ActivityTimeline Usage

**Fetch and Display:**
```jsx
const [activities, setActivities] = useState([]);
const [loading, setLoading] = useState(false);

useEffect(() => {
  const fetchActivities = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/reports/${reportId}/activity?limit=50`);
      setActivities(response.data.data);
    } finally {
      setLoading(false);
    }
  };
  fetchActivities();
}, [reportId]);

return <ActivityTimeline activities={activities} loading={loading} />;
```

## 📍 Specific Page Instructions

### AllReportsPage.jsx

**Location**: Report title area
```jsx
{filteredReports.map((report, index) => (
  <Link key={report.id} to={`/reports/${report.id}`}>
    {/* Add here: CategoryBadge with title */}
    <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
      <div style={{ fontSize: typography.bodyText, fontWeight: typography.semiBold }}>
        {report.title}
      </div>
      {report.category && <CategoryBadge category={report.category} size="small" />}
    </div>
    
    {/* Add here: SyncStatusBadge on right */}
    <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
      {/* existing badges */}
      <SyncStatusBadge syncStatus={report.syncStatus || 'synced'} />
    </div>
  </Link>
))}
```

### ReportDetailsPage.jsx

**Location**: Near top with other badges
```jsx
<div style={{ display: 'flex', gap: spacing.md, marginBottom: spacing.lg }}>
  {report.category && <CategoryBadge category={report.category} />}
  <SyncStatusBadge syncStatus={report.syncStatus} />
</div>

{/* Report content... */}

{/* Activity section at bottom */}
<div style={{ marginTop: spacing.xl }}>
  <h2>Activity History</h2>
  <ActivityTimeline 
    activities={activities} 
    loading={loading}
    onLoadMore={() => loadMoreActivities()}
  />
</div>
```

### DashboardPage.jsx

**Location**: Recent reports section
```jsx
{recentReports.map(report => (
  <div key={report.id} style={{ padding: spacing.md }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <h3>{report.title}</h3>
        {report.category && <CategoryBadge category={report.category} size="small" />}
      </div>
      <SyncStatusBadge syncStatus={report.syncStatus} />
    </div>
  </div>
))}
```

### MyReportsPage.jsx

**Location**: Same as AllReportsPage
```jsx
{/* Same pattern as AllReportsPage */}
```

### EditReportPage.jsx

**Location**: Form header
```jsx
{report.category && (
  <div style={{ marginBottom: spacing.md }}>
    <label>Current Category:</label>
    <CategoryBadge category={report.category} />
  </div>
)}
```

### AdminDashboardPage.jsx

**Location**: Report table rows
```jsx
<tr>
  <td>
    <div style={{ display: 'flex', gap: spacing.sm }}>
      {item.category && <CategoryBadge category={item.category} size="small" />}
      <span>{item.title}</span>
    </div>
  </td>
  <td>{item.creator.fullName}</td>
  <td><StatusBadge status={item.status} /></td>
  <td><SyncStatusBadge syncStatus={item.syncStatus} /></td>
</tr>
```

## 📡 API Data Verification

### Check Backend Returns Required Fields:

```bash
# Test AllReports endpoint
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3001/api/v1/reports

# Should include:
{
  "reports": [{
    "category": "broken_water_point",
    "syncStatus": "synced"  // May need backend addition
  }]
}
```

### If syncStatus Missing:

Add to ReportController.getReport and listReports:
```javascript
const formatted = {
  ...report,
  syncStatus: report.pending_sync ? 'pending_sync' : 'synced'
};
```

## 🎨 Styling Guidelines

**Component Spacing:**
```javascript
// Use consistent gaps
gap: spacing.sm    // For tight components
gap: spacing.md    // For regular spacing
gap: spacing.lg    // For sections

// Alignment
alignItems: 'center'  // Vertical center
justifyContent: 'space-between'  // Distribute items
```

**Container Structure:**
```jsx
{/* Title row: flex with gap sm */}
<div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
  <h3>Title</h3>
  <CategoryBadge />
</div>

{/* Meta row: smaller text, muted color */}
<div style={{ fontSize: typography.metadata, color: colors.mutedSecondary }}>
  FT-{id} • Creator • Date
</div>

{/* Badge row: flex with gap md */}
<div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
  <PriorityBadge />
  <StatusBadge />
  <SyncStatusBadge />
</div>
```

## ✅ Implementation Order

1. **AllReportsPage** - Master report list
2. **MyReportsPage** - Personal report list (same pattern)
3. **DashboardPage** - Recent reports summary
4. **ReportDetailsPage** - Full details with timeline
5. **EditReportPage** - Form with category display
6. **AdminDashboardPage** - Admin table view

## 🚨 Common Issues & Solutions

**Issue**: CategoryBadge not showing
```javascript
// Make sure report has category property
// Add fallback: {report.category && <CategoryBadge ... />}
```

**Issue**: SyncStatusBadge color wrong
```javascript
// Verify syncStatus value is one of: 
// 'pending_initial_sync', 'pending_sync', 'synced', 'in_sync', 'failed', 'conflicted'
// Default to 'synced' if undefined: syncStatus={report.syncStatus || 'synced'}
```

**Issue**: ActivityTimeline not loading
```javascript
// Make sure API endpoint returns proper format:
// { data: [ { id, actionType, timestamp, description, user } ] }
// Check API call: GET /reports/{id}/activity
```

## 🔗 Related Files

- Component sources: `frontend/src/components/`
- Design tokens: `frontend/src/theme/designSystem.js`
- Status utilities: `frontend/src/utils/statusHelpers.js`
- Category utilities: `frontend/src/utils/categoryHelpers.js`
- API service: `frontend/src/services/api.js`

---

**Status**: Ready for implementation  
**Complexity**: Low - Components are pre-built and styled  
**Testing**: Manual UI verification needed after rendering
