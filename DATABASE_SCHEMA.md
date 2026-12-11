# PostgreSQL Database Schema

## Offline Field Issue Tracker

**Version**: 1.0.0  
**Last Updated**: 2024-01-15  
**PostgreSQL Version**: 14+

This document describes the complete database schema for the Offline Field Issue Tracker application.

## Tables Overview

The database consists of 9 core tables:

1. **users** - User account and authentication
2. **reports** - Core issue/report data with versioning
3. **activity_logs** - Immutable audit log of modifications
4. **audit_trails** - Cryptographically verified audit trail
5. **sync_metadata** - Version tracking for synchronization
6. **conflict_records** - Detected conflicts and resolutions
7. **duplicate_candidates** - Similarity-scored duplicate pairs
8. **deduplication_requests** - Consolidation operations
9. **sessions** - User session and device tracking

## Migration Files

All 9 migrations are located in `database/migrations/`:

- `001_create_users_table.sql` - User authentication table
- `002_create_reports_table.sql` - Core reports table with versioning
- `003_create_activity_logs_table.sql` - Activity audit logs
- `004_create_audit_trails_table.sql` - Hash-chain audit trails
- `005_create_sync_metadata_table.sql` - Sync version tracking
- `006_create_conflict_records_table.sql` - Conflict storage
- `007_create_duplicate_candidates_table.sql` - Duplicate detection
- `008_create_deduplication_requests_table.sql` - Consolidation requests
- `009_create_sessions_table.sql` - Session management

## Key Design Features

### UUID Primary Keys
All tables use UUID primary keys with `DEFAULT gen_random_uuid()`:
- Globally unique across all systems
- Can be generated client-side or server-side
- Better for distributed/horizontal scaling

### Soft Deletes
Reports use soft deletes (`is_deleted` flag) instead of hard deletes:
- Preserves data history
- Enables recovery within retention period
- Maintains referential integrity

### Versioning
Both reports and sync_metadata track versions:
- `local_version_number` - Client's current version
- `server_version_number` - Server's current version
- Enables three-way merge for conflict resolution

### Immutable Audit Trails
Activity logs and audit trails cannot be modified:
- append-only tables
- Hash chain for tamper detection
- Retention policy (7-day hold before deletion)

### Indexes
50+ indexes optimized for common query patterns:
- Composite indexes for multi-field queries
- Performance target: single report < 50ms, listings < 500ms

### Constraints
Comprehensive data validation:
- CHECK constraints for valid enums
- UNIQUE constraints for email and sync_metadata
- Foreign key constraints with appropriate cascading
- Length constraints for text fields

## Foreign Key Relationships

### One-to-Many
- users → reports (creator_id)
- users → activity_logs (user_id)
- reports → activity_logs (report_id, ON DELETE CASCADE)
- reports → conflict_records (report_id, ON DELETE CASCADE)
- reports → audit_trails (report_id, ON DELETE CASCADE)

### One-to-One
- reports ↔ sync_metadata (UNIQUE foreign key)
- users ↔ sessions (multi-device support)

### Many-to-Many (Implicit)
- reports ↔ duplicate_candidates
- reports ↔ deduplication_requests

## Field Reference

### Valid Report Status Values
- `open` - Newly created, unassigned
- `in_progress` - Being worked on
- `resolved` - Completed or fixed
- `duplicate` - Marked as duplicate of another
- `invalid` - Determined to be invalid

### Valid Priority Levels
- `low` - Non-urgent
- `medium` - Standard priority
- `high` - Urgent
- `critical` - Immediate action required

### Valid User Roles
- `field_worker` - Field data entry and reporting
- `coordinator` - Coordination and review
- `admin` - System administration

### Valid Network Status
- `online` - Internet connected
- `offline` - No internet connection

### Valid Action Types
- `create` - Report created
- `update` - Report modified
- `delete` - Report deleted
- `status_change` - Status changed
- `sync` - Synchronization event
- `duplicate_detection` - Duplicate scan completed
- `conflict_resolution` - Conflict resolved

### Valid Conflict Resolution Strategies
- `local_wins` - Client version preferred (field worker priority)
- `server_wins` - Server version preferred
- `merged` - Automatic merge of non-conflicting changes
- `manual_review` - Coordinator manual resolution

### Valid Duplicate Detection Methods
- `levenshtein` - String similarity via Levenshtein distance
- `semantic` - ML-based semantic similarity
- `both` - Combined detection method

## Validation Rules

### Title and Description
- Title: 10-200 characters
- Description: 20-2000 characters

### Location Coordinates
- Latitude: -90 to 90 (must be paired with longitude)
- Longitude: -180 to 180 (must be paired with latitude)
- Both NULL or both present (no half-pairs)

### Similarity Scores
- Range: 0-100 (percentage)
- Precision: 2 decimal places
- NULL allowed for unpopulated detection methods

### Version Numbers
- Must be positive integers > 0
- Incremented on successful sync

### Email Format
- Valid email address format
- Always stored as lowercase
- UNIQUE constraint

## Index Strategy

The schema includes 50+ indexes optimized for:

1. **Report Lookup**
   - By creator: `idx_reports_creator_id`
   - By status: `idx_reports_status`
   - By timestamp: `idx_reports_created_at`
   - Composite: `idx_reports_creator_status_created`

2. **Activity Retrieval**
   - By report: `idx_activity_logs_report_id`
   - By timestamp: `idx_activity_logs_report_timestamp`
   - By action type: `idx_activity_logs_action_type`

3. **Conflict Management**
   - By status: `idx_conflict_records_status`
   - By timestamp: `idx_conflict_records_created_at`

4. **Duplicate Detection**
   - By similarity score: `idx_duplicate_candidates_combined_score`
   - By status: `idx_duplicate_candidates_status`

## Data Types

- **UUID**: Primary keys and distributed IDs
- **VARCHAR(n)**: Fixed-length strings
- **TEXT**: Variable-length strings (unlimited)
- **JSONB**: Binary JSON for complex data
- **DECIMAL(p,s)**: High-precision decimals (coordinates, scores)
- **NUMERIC(p,s)**: Decimal numbers
- **BOOLEAN**: True/false flags
- **TIMESTAMP WITH TIME ZONE**: All timestamps (timezone-aware)
- **INET**: IP addresses
- **UUID[]**: Arrays of UUIDs
- **TEXT[]**: Arrays of text

## Seed Data

Development seed data included in `database/seeds/dev-data.sql`:

**Test Users:**
- worker1@example.com - field_worker
- worker2@example.com - field_worker
- coordinator1@example.com - coordinator
- admin@example.com - admin

**Sample Reports:**
- Water pipe burst (open, high priority)
- Damaged fence (open, medium priority)
- Soil contamination (in_progress, critical priority)
- Repair power line (resolved, high priority)
- Water pipe failure (duplicate)

**Activity Logs:** 3 sample entries tracking report changes

**Sync Metadata:** Version tracking for all sample reports

**Duplicate Candidates:** 1 pair with Levenshtein + semantic scores

## Setup Instructions

1. Create database: `createdb field_tracker_dev`
2. Run migrations in order (001-009)
3. Load seed data: `psql -d field_tracker_dev -f database/seeds/dev-data.sql`
4. Verify tables: `psql -d field_tracker_dev -c "\dt"`

See `DATABASE_SETUP.md` for detailed instructions.

## Performance Targets

- Single report retrieval: < 50ms
- List reports with filters: < 500ms
- Activity log queries: < 300ms
- Duplicate candidate listing: < 1000ms
- Audit trail queries: < 800ms

## Backup and Recovery

```bash
# Full backup
pg_dump -d field_tracker_dev -F c -f backup.dump

# Restore
pg_restore -d field_tracker_dev backup.dump
```

## End of Database Schema

For detailed schema specifications, see individual migration files in `database/migrations/`.
