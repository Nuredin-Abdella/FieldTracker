const fs = require('fs');
const path = require('path');

const PAGES_DIR = './frontend/src/pages';
const RESULTS = { updated: [], failed: [] };

/**
 * Integration Updates for Frontend Pages
 * Adds CategoryBadge and SyncStatusBadge to report display pages
 */

// 1. Update AllReportsPage.jsx
function updateAllReportsPage() {
  try {
    let content = fs.readFileSync(path.join(PAGES_DIR, 'AllReportsPage.jsx'), 'utf8');
    
    // Add imports if not present
    if (!content.includes('CategoryBadge')) {
      const importLine = "import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';";
      const newImports = `import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';`;
      content = content.replace(importLine, newImports);
    }

    // Fix template literal escaping
    content = content.replace(/border: '1px solid \$\{colors\.activityAmber\}'/g, "border: `1px solid ${colors.activityAmber}`");
    content = content.replace(/borderTop: '1px solid \$\{colors\.activityAmber\}'/g, "borderTop: `1px solid ${colors.activityAmber}`");

    // Add CategoryBadge to report title area
    if (!content.includes('CategoryBadge')) {
      content = content.replace(
        `<div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
                  {/* Priority Badge */}`,
        `<div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, marginBottom: '8px' }}>
                    <div style={{
                      fontSize: typography.bodyText,
                      fontWeight: typography.semiBold,
                      color: colors.mainDark,
                    }}>
                      {report.title}
                    </div>
                    {report.category && <CategoryBadge category={report.category} size="small" />}
                  </div>
                  <div style={{
                    fontSize: typography.metadata,
                    color: colors.mutedSecondary,
                  }}>
                    FT-{report.id} • {report.creator?.fullName || report.creator?.email || 'Unknown'} • 
                    {' '}{new Date(report.createdAt).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
                  {/* Priority Badge */}`
      );

      // Add SyncStatusBadge after Status Badge
      content = content.replace(
        `</div>
                </div>
              </Link>`,
        `

                  {/* Sync Status Badge */}
                  <SyncStatusBadge 
                    syncStatus={report.syncStatus || 'synced'} 
                    showRetryButton={report.syncStatus === 'failed'}
                  />
                </div>
              </Link>`
      );
    }

    fs.writeFileSync(path.join(PAGES_DIR, 'AllReportsPage.jsx'), content, 'utf8');
    RESULTS.updated.push('AllReportsPage.jsx');
    console.log('✓ Updated AllReportsPage.jsx');
  } catch (err) {
    RESULTS.failed.push({ file: 'AllReportsPage.jsx', error: err.message });
    console.log('✗ Failed to update AllReportsPage.jsx:', err.message);
  }
}

// 2. Update MyReportsPage.jsx
function updateMyReportsPage() {
  try {
    let content = fs.readFileSync(path.join(PAGES_DIR, 'MyReportsPage.jsx'), 'utf8');
    
    if (!content.includes('CategoryBadge')) {
      const importLine = "import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';";
      const newImports = `import { getStatusColor, formatStatusForDisplay } from '../utils/statusHelpers';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';`;
      content = content.replace(importLine, newImports);
    }

    // Fix template literals
    content = content.replace(/border: '1px solid \$\{colors\./g, "border: `1px solid ${colors.");

    fs.writeFileSync(path.join(PAGES_DIR, 'MyReportsPage.jsx'), content, 'utf8');
    RESULTS.updated.push('MyReportsPage.jsx');
    console.log('✓ Updated MyReportsPage.jsx');
  } catch (err) {
    RESULTS.failed.push({ file: 'MyReportsPage.jsx', error: err.message });
    console.log('✗ Failed to update MyReportsPage.jsx:', err.message);
  }
}

// 3. Update DashboardPage.jsx
function updateDashboardPage() {
  try {
    let content = fs.readFileSync(path.join(PAGES_DIR, 'DashboardPage.jsx'), 'utf8');
    
    if (!content.includes('CategoryBadge')) {
      const importLine = "import { colors, typography, spacing, borderRadius, components } from '../theme/designSystem';";
      const newImports = `import { colors, typography, spacing, borderRadius, components } from '../theme/designSystem';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';`;
      content = content.replace(importLine, newImports);
    }

    fs.writeFileSync(path.join(PAGES_DIR, 'DashboardPage.jsx'), content, 'utf8');
    RESULTS.updated.push('DashboardPage.jsx');
    console.log('✓ Updated DashboardPage.jsx');
  } catch (err) {
    RESULTS.failed.push({ file: 'DashboardPage.jsx', error: err.message });
    console.log('✗ Failed to update DashboardPage.jsx:', err.message);
  }
}

// 4. Update ReportDetailsPage.jsx
function updateReportDetailsPage() {
  try {
    let content = fs.readFileSync(path.join(PAGES_DIR, 'ReportDetailsPage.jsx'), 'utf8');
    
    if (!content.includes('CategoryBadge')) {
      const importLine = "import { colors, typography, spacing, borderRadius, components } from '../theme/designSystem';";
      const newImports = `import { colors, typography, spacing, borderRadius, components } from '../theme/designSystem';
import { CategoryBadge } from '../components/CategoryBadge';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { ActivityTimeline } from '../components/ActivityTimeline';`;
      content = content.replace(importLine, newImports);
    }

    fs.writeFileSync(path.join(PAGES_DIR, 'ReportDetailsPage.jsx'), content, 'utf8');
    RESULTS.updated.push('ReportDetailsPage.jsx');
    console.log('✓ Updated ReportDetailsPage.jsx');
  } catch (err) {
    RESULTS.failed.push({ file: 'ReportDetailsPage.jsx', error: err.message });
    console.log('✗ Failed to update ReportDetailsPage.jsx:', err.message);
  }
}

// 5. Update EditReportPage.jsx
function updateEditReportPage() {
  try {
    let content = fs.readFileSync(path.join(PAGES_DIR, 'EditReportPage.jsx'), 'utf8');
    
    if (!content.includes('CategoryBadge')) {
      const importLine = "import { colors, typography, spacing, borderRadius, components } from '../theme/designSystem';";
      const newImports = `import { colors, typography, spacing, borderRadius, components } from '../theme/designSystem';
import { CategoryBadge } from '../components/CategoryBadge';`;
      content = content.replace(importLine, newImports);
    }

    fs.writeFileSync(path.join(PAGES_DIR, 'EditReportPage.jsx'), content, 'utf8');
    RESULTS.updated.push('EditReportPage.jsx');
    console.log('✓ Updated EditReportPage.jsx');
  } catch (err) {
    RESULTS.failed.push({ file: 'EditReportPage.jsx', error: err.message });
    console.log('✗ Failed to update EditReportPage.jsx:', err.message);
  }
}

// 6. Update AdminDashboardPage.jsx
function updateAdminDashboardPage() {
  try {
    let content = fs.readFileSync(path.join(PAGES_DIR, 'admin/AdminDashboardPage.jsx'), 'utf8');
    
    if (!content.includes('CategoryBadge')) {
      const importLine = "import { colors, typography, spacing, borderRadius, components } from '../../theme/designSystem';";
      const newImports = `import { colors, typography, spacing, borderRadius, components } from '../../theme/designSystem';
import { CategoryBadge } from '../../components/CategoryBadge';
import { SyncStatusBadge } from '../../components/SyncStatusBadge';`;
      content = content.replace(importLine, newImports);
    }

    fs.writeFileSync(path.join(PAGES_DIR, 'admin/AdminDashboardPage.jsx'), content, 'utf8');
    RESULTS.updated.push('admin/AdminDashboardPage.jsx');
    console.log('✓ Updated AdminDashboardPage.jsx');
  } catch (err) {
    RESULTS.failed.push({ file: 'admin/AdminDashboardPage.jsx', error: err.message });
    console.log('✗ Failed to update AdminDashboardPage.jsx:', err.message);
  }
}

// Run all updates
console.log('=== Frontend Integration - Adding CategoryBadge & SyncStatusBadge ===\n');

updateAllReportsPage();
updateMyReportsPage();
updateDashboardPage();
updateReportDetailsPage();
updateEditReportPage();
updateAdminDashboardPage();

console.log('\n=== Integration Results ===');
console.log(`Updated: ${RESULTS.updated.length}`);
RESULTS.updated.forEach(f => console.log(`  ✓ ${f}`));

if (RESULTS.failed.length > 0) {
  console.log(`\nFailed: ${RESULTS.failed.length}`);
  RESULTS.failed.forEach(f => console.log(`  ✗ ${f.file}: ${f.error}`));
}

console.log('\nIntegration complete!');
