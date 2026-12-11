# Database Setup and Installation Guide

## Offline Field Issue Tracker - PostgreSQL Database

**Version**: 1.0.0  
**Last Updated**: 2024-01-15  
**PostgreSQL Required**: 14+

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Database Creation](#database-creation)
3. [Running Migrations](#running-migrations)
4. [Loading Seed Data](#loading-seed-data)
5. [Verification](#verification)
6. [Configuration](#configuration)
7. [Testing](#testing)
8. [Maintenance](#maintenance)

---

## Prerequisites

### System Requirements

- PostgreSQL 14 or later
- Node.js 18+ (for backend integration)
- psql command-line client
- Minimum 1 GB free disk space

### Installation

#### On macOS (Homebrew)
```bash
brew install postgresql@14
brew services start postgresql@14
```

#### On Ubuntu/Debian
```bash
sudo apt-get update
sudo apt-get install postgresql-14 postgresql-contrib-14
sudo systemctl start postgresql
```

#### On Windows
1. Download PostgreSQL from https://www.postgresql.org/download/windows/
2. Run the installer
3. Note the superuser (postgres) password
4. Use pgAdmin or psql for database operations

### Verify Installation

```bash
psql --version
# Should output: psql (PostgreSQL) 14.x
```

---

## Database Creation

### Step 1: Connect to PostgreSQL

```bash
# Connect as superuser
psql -U postgres

# Or set password interactively
psql -U postgres -h localhost
```

### Step 2: Create the Database

```sql
-- Create development database
CREATE DATABASE field_tracker_dev 
  ENCODING 'UTF8' 
  LOCALE 'en_US.UTF-8'
  TEMPLATE template0;

-- Create test database (for running tests)
CREATE DATABASE field_tracker_test 
  ENCODING 'UTF8' 
  LOCALE 'en_US.UTF-8'
  TEMPLATE template0;

-- Create production database
CREATE DATABASE field_tracker_prod 
  ENCODING 'UTF8' 
  LOCALE 'en_US.UTF-8'
  TEMPLATE template0;
```

### Step 3: Verify Database Creation

```sql
\l  -- List all databases
```

You should see `field_tracker_dev`, `field_tracker_test`, and optionally `field_tracker_prod`.

---

## Running Migrations

### Method 1: Using psql (Direct SQL)

Navigate to your project directory and run migrations in order:

```bash
cd /path/to/FieldTracks

# Run each migration in sequence
psql -U postgres -d field_tracker_dev -f database/migrations/001_create_users_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/002_create_reports_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/003_create_activity_logs_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/004_create_audit_trails_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/005_create_sync_metadata_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/006_create_conflict_records_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/007_create_duplicate_candidates_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/008_create_deduplication_requests_table.sql
psql -U postgres -d field_tracker_dev -f database/migrations/009_create_sessions_table.sql
```

### Method 2: Using a Shell Script

Create `run_migrations.sh`:

```bash
#!/bin/bash

DB_NAME="field_tracker_dev"
DB_USER="postgres"
MIGRATIONS_DIR="database/migrations"

for migration in $(ls $MIGRATIONS_DIR/*_[0-9]*.sql | sort); do
  if [[ ! $migration == *"rollback"* ]]; then
    echo "Running: $(basename $migration)"
    psql -U $DB_USER -d $DB_NAME -f $migration
    if [ $? -eq 0 ]; then
      echo "✓ Success"
    else
      echo "✗ Failed"
      exit 1
    fi
  fi
done

echo "All migrations completed successfully!"
```

Run it:
```bash
chmod +x run_migrations.sh
./run_migrations.sh
```

### Method 3: Using Node.js Migration Tool (Recommended for Production)

Install migration tool:
```bash
npm install --save-dev node-migrate
```

Configure `migrate.json`:
```json
{
  "migrationsDirectory": "database/migrations",
  "changelogCollectionName": "migrations",
  "connection": {
    "connectionString": "postgresql://postgres:password@localhost:5432/field_tracker_dev"
  }
}
```

Run migrations:
```bash
npm run migrate up
```

---

## Loading Seed Data

### For Development

```bash
psql -U postgres -d field_tracker_dev -f database/seeds/dev-data.sql
```

### For Testing

```bash
# Create test database with schema
psql -U postgres -d field_tracker_test -f database/migrations/001_create_users_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/002_create_reports_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/003_create_activity_logs_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/004_create_audit_trails_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/005_create_sync_metadata_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/006_create_conflict_records_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/007_create_duplicate_candidates_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/008_create_deduplication_requests_table.sql
psql -U postgres -d field_tracker_test -f database/migrations/009_create_sessions_table.sql

# Load test data
psql -U postgres -d field_tracker_test -f database/seeds/dev-data.sql
```

---

## Verification

### Step 1: Verify All Tables Exist

```bash
psql -U postgres -d field_tracker_dev -c "\dt"
```

Expected output showing 9 tables:
- users
- reports
- activity_logs
- audit_trails
- sync_metadata
- conflict_records
- duplicate_candidates
- deduplication_requests
- sessions

### Step 2: Verify Table Structure

```bash
# Check users table
psql -U postgres -d field_tracker_dev -c "\d users"

# Check reports table with constraints
psql -U postgres -d field_tracker_dev -c "\d+ reports"
```

### Step 3: Verify Indexes

```bash
psql -U postgres -d field_tracker_dev -c "SELECT tablename, indexname FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname;"
```

Expected: 50+ indexes across all tables

### Step 4: Verify Foreign Keys

```bash
psql -U postgres -d field_tracker_dev << EOF
SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
ORDER BY tc.table_name;
EOF
```

---

## Configuration

### Environment Variables

Create `.env` file in project root:

```env
# PostgreSQL Connection
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_secure_password
DB_NAME=field_tracker_dev

# Or use connection string
DATABASE_URL=postgresql://postgres:password@localhost:5432/field_tracker_dev

# Node Environment
NODE_ENV=development

# JWT Secrets (required for authentication)
JWT_SECRET=your_jwt_secret_key_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
JWT_EXPIRY=28800  # 8 hours in seconds
JWT_REFRESH_EXPIRY=2592000  # 30 days in seconds
```

### Create .env.example

```bash
cp .env .env.example
# Edit .env.example to remove sensitive values
```

---

## Testing

### Test 1: Table Creation Verification

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Count tables
SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';
-- Should return: 9

-- Check users table exists
SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users');
-- Should return: t

-- Check all table names
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
EOF
```

### Test 2: Foreign Key Relationships

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Test foreign key constraint
BEGIN;
INSERT INTO reports (title, description, creator_id)
VALUES ('Test Report', 'This is a test report', '12345678-1234-1234-1234-123456789012'::UUID);
-- Should fail: creator_id doesn't exist
ROLLBACK;
EOF
```

### Test 3: Unique Constraints

```sql
psql -U postgres -d field_tracker_dev << EOF
BEGIN;
INSERT INTO users (email, password_hash, first_name, last_name)
VALUES ('test@example.com', 'hash1', 'Test', 'User');

INSERT INTO users (email, password_hash, first_name, last_name)
VALUES ('test@example.com', 'hash2', 'Test', 'User2');
-- Should fail: duplicate email
ROLLBACK;
EOF
```

### Test 4: Check Constraints

```sql
psql -U postgres -d field_tracker_dev << EOF
BEGIN;
INSERT INTO reports (title, description, creator_id, priority)
VALUES ('Test', 'Test description', '550e8400-e29b-41d4-a716-446655440001'::UUID, 'invalid_priority');
-- Should fail: invalid priority
ROLLBACK;

BEGIN;
INSERT INTO reports (title, description, creator_id)
VALUES ('X', 'Too short description', '550e8400-e29b-41d4-a716-446655440001'::UUID);
-- Should fail: title < 10 characters
ROLLBACK;
EOF
```

### Test 5: Valid Data Insertion

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Insert a valid user
INSERT INTO users (email, password_hash, first_name, last_name, role)
VALUES ('worker@example.com', '\$2b\$10\$hash...', 'John', 'Worker', 'field_worker')
ON CONFLICT (email) DO NOTHING;

-- Insert a valid report
INSERT INTO reports (
  title, description, creator_id, priority,  status,
  location_lat, location_lng, location_address, category
) VALUES (
  'Water Pipe Burst', 
  'Large water pipe burst discovered in Field A section B.',
  (SELECT id FROM users WHERE email = 'worker@example.com'),
  'high',
  'open',
  40.7128, -74.0060, '123 Main St, Springfield, IL',
  'infrastructure'
);

-- Verify insertion
SELECT * FROM reports WHERE title = 'Water Pipe Burst';
EOF
```

### Test 6: Sync Metadata Synchronization

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Get a report and its sync metadata
SELECT
  r.id,
  r.title,
  r.server_version_number,
  sm.local_version_number,
  sm.server_version_number,
  sm.last_sync_at
FROM reports r
LEFT JOIN sync_metadata sm ON r.id = sm.report_id
WHERE r.id = '550e8400-e29b-41d4-a716-446655450001'::UUID;
EOF
```

### Test 7: Conflict Record Creation

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Insert a conflict record (manual test)
INSERT INTO conflict_records (
  report_id,
  local_version_number,
  server_version_number,
  local_version_data,
  server_version_data,
  status
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  1,
  2,
  '{"title": "Local Title", "status": "open"}',
  '{"title": "Server Title", "status": "in_progress"}',
  'pending'
);

-- Verify
SELECT id, status, resolution_strategy FROM conflict_records WHERE report_id = '550e8400-e29b-41d4-a716-446655450001'::UUID;
EOF
```

### Test 8: Activity Log Immutability

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Insert activity log
INSERT INTO activity_logs (
  report_id, action_type, user_id, device_id, network_status
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  'create',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  'device-001',
  'online'
);

-- Attempt to update (should fail if immutability enforced)
-- UPDATE activity_logs SET action_type = 'update' WHERE report_id = '550e8400-e29b-41d4-a716-446655450001'::UUID;

-- Verify insert worked
SELECT id, action_type, timestamp FROM activity_logs WHERE report_id = '550e8400-e29b-41d4-a716-446655450001'::UUID;
EOF
```

### Test 9: Duplicate Candidate Ordering

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Insert duplicate candidate (always order IDs)
INSERT INTO duplicate_candidates (
  report_id_1, report_id_2, combined_score, detection_method, status
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,  -- Smaller UUID (lexicographically)
  '550e8400-e29b-41d4-a716-446655450005'::UUID,  -- Larger UUID
  85.5,
  'both',
  'pending'
);

-- Verify order is maintained
SELECT report_id_1, report_id_2, combined_score FROM duplicate_candidates;
EOF
```

### Test 10: Deduplication Request Creation

```sql
psql -U postgres -d field_tracker_dev << EOF
-- Insert deduplication request
INSERT INTO deduplication_requests (
  primary_report_id,
  secondary_report_ids,
  created_by,
  status
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  ARRAY['550e8400-e29b-41d4-a716-446655450005'::UUID],
  '550e8400-e29b-41d4-a716-446655440003'::UUID,
  'pending'
);

-- Verify
SELECT id, status, primary_report_id FROM deduplication_requests LIMIT 1;
EOF
```

---

## Maintenance

### Regular Maintenance Tasks

#### Weekly: Analyze

```bash
psql -U postgres -d field_tracker_dev -c "ANALYZE;"
```

#### Monthly: Full Vacuum

```bash
psql -U postgres -d field_tracker_dev -c "VACUUM FULL ANALYZE;"
```

#### Check Database Size

```bash
psql -U postgres -d field_tracker_dev -c "SELECT pg_size_pretty(pg_database_size('field_tracker_dev'));"
```

#### Check Table Sizes

```bash
psql -U postgres -d field_tracker_dev << EOF
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
EOF
```

### Backup and Recovery

#### Full Backup (Custom Format)

```bash
pg_dump -U postgres -d field_tracker_dev -F c -f backup_$(date +%Y%m%d).dump
```

#### Full Restore

```bash
pg_restore -U postgres -d field_tracker_dev -c backup_20240115.dump
```

#### Plain Text Backup (for version control)

```bash
pg_dump -U postgres -d field_tracker_dev > schema_backup.sql
```

---

## Troubleshooting

### "Connection refused"

```bash
# Check if PostgreSQL is running
psql -U postgres -c "SELECT version();"

# Start PostgreSQL
brew services start postgresql@14  # macOS
sudo systemctl start postgresql     # Linux
```

### "Role 'postgres' does not exist"

```bash
# Reinitialize PostgreSQL cluster
initdb /usr/local/var/postgres  # macOS
sudo pg_createcluster 14 main   # Linux
```

### "Database does not exist"

```bash
# Recreate database
psql -U postgres -c "CREATE DATABASE field_tracker_dev;"
```

### "Password authentication failed"

```bash
# Reset postgres password
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'newpassword';"
```

---

## End of Database Setup Guide

For schema documentation, see `DATABASE_SCHEMA.md`.
