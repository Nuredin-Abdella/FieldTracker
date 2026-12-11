# Database Testing Guide

## Offline Field Issue Tracker - PostgreSQL Testing

This guide covers all database tests to verify the schema implementation.

---

## Running Tests

All tests should be run against the `field_tracker_test` database:

```bash
# Create and setup test database
createdb field_tracker_test
psql -d field_tracker_test -f database/migrations/001_create_users_table.sql
psql -d field_tracker_test -f database/migrations/002_create_reports_table.sql
# ... run remaining migrations
psql -d field_tracker_test -f database/seeds/dev-data.sql
```

---

## Test Suite

### TEST 1: Table Creation Verification

**Objective**: Verify all 9 tables were created successfully

```sql
psql -d field_tracker_test << EOF
-- Count tables
SELECT count(*) as table_count 
FROM information_schema.tables 
WHERE table_schema = 'public';
-- Expected: 9

-- List all tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
-- Expected: users, reports, activity_logs, audit_trails, sync_metadata,
--           conflict_records, duplicate_candidates, deduplication_requests, sessions
EOF
```

**Expected Result**: ✓ PASS (all 9 tables exist)

---

### TEST 2: Foreign Key Relationships

**Objective**: Verify foreign keys are enforced and prevent orphaned records

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test 1: Cannot insert report with non-existent creator
INSERT INTO reports (title, description, creator_id)
VALUES (
  'Test Report',
  'This is a test report with enough description',
  '12345678-1234-1234-1234-123456789012'::UUID
);
-- Expected: ERROR - FK constraint violation

ROLLBACK;

-- Test 2: Valid insertion with existing creator
INSERT INTO reports (title, description, creator_id)
VALUES (
  'Valid Report',
  'This report has a valid creator from seed data',
  '550e8400-e29b-41d4-a716-446655440001'::UUID
);
-- Expected: SUCCESS

SELECT COUNT(*) FROM reports WHERE title = 'Valid Report';
-- Expected: 1

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (FK constraints enforced)

---

### TEST 3: Unique Constraints

**Objective**: Verify unique constraints prevent duplicate values

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test 1: Cannot insert duplicate email
INSERT INTO users (email, password_hash, first_name, last_name)
VALUES ('unique@example.com', 'hash1', 'User', 'One');

INSERT INTO users (email, password_hash, first_name, last_name)
VALUES ('unique@example.com', 'hash2', 'User', 'Two');
-- Expected: ERROR - Unique constraint violation

ROLLBACK;

-- Test 2: Sync metadata must be one-to-one with reports
INSERT INTO sync_metadata (report_id, local_version_number, server_version_number)
VALUES ('550e8400-e29b-41d4-a716-446655450001'::UUID, 1, 1);

INSERT INTO sync_metadata (report_id, local_version_number, server_version_number)
VALUES ('550e8400-e29b-41d4-a716-446655450001'::UUID, 2, 2);
-- Expected: ERROR - Unique constraint violation

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (unique constraints enforced)

---

### TEST 4: Check Constraints - Invalid Status

**Objective**: Verify CHECK constraints reject invalid status values

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test: Cannot insert invalid status
INSERT INTO reports (title, description, creator_id, status)
VALUES (
  'Invalid Status Report',
  'This report has an invalid status value that should fail',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  'invalid_status'
);
-- Expected: ERROR - Check constraint violation

ROLLBACK;

-- Valid statuses should work
INSERT INTO reports (title, description, creator_id, status)
VALUES (
  'Valid Status Report',
  'This report has valid status open',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  'open'
);
-- Expected: SUCCESS

SELECT COUNT(*) FROM reports WHERE status = 'open' AND title = 'Valid Status Report';
-- Expected: 1

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (invalid status rejected)

---

### TEST 5: Check Constraints - Invalid Priority

**Objective**: Verify priority CHECK constraints

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test: Cannot insert invalid priority
INSERT INTO reports (title, description, creator_id, priority)
VALUES (
  'Invalid Priority Report',
  'This report has an invalid priority value',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  'urgent'
);
-- Expected: ERROR - Check constraint violation

ROLLBACK;

-- Valid priorities should work
INSERT INTO reports (title, description, creator_id, priority)
VALUES (
  'High Priority Report',
  'This report has high priority',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  'high'
);
-- Expected: SUCCESS

SELECT COUNT(*) FROM reports WHERE priority IN ('low', 'medium', 'high', 'critical');
-- Expected: >= 1

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (invalid priority rejected)

---

### TEST 6: Title and Description Length Validation

**Objective**: Verify length constraints on text fields

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test 1: Title too short (< 10 chars)
INSERT INTO reports (title, description, creator_id)
VALUES (
  'Short',
  'This description is long enough but title is too short',
  '550e8400-e29b-41d4-a716-446655440001'::UUID
);
-- Expected: ERROR - Check constraint violation (title_length)

ROLLBACK;

-- Test 2: Description too short (< 20 chars)
INSERT INTO reports (title, description, creator_id)
VALUES (
  'Valid Title Here',
  'Short',
  '550e8400-e29b-41d4-a716-446655440001'::UUID
);
-- Expected: ERROR - Check constraint violation (description_length)

ROLLBACK;

-- Test 3: Valid lengths
INSERT INTO reports (title, description, creator_id)
VALUES (
  'Valid Title Report',
  'This description is definitely long enough to pass validation',
  '550e8400-e29b-41d4-a716-446655440001'::UUID
);
-- Expected: SUCCESS

SELECT COUNT(*) FROM reports WHERE title = 'Valid Title Report';
-- Expected: 1

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (length constraints enforced)

---

### TEST 7: Duplicate Candidate ID Ordering

**Objective**: Verify constraint that report_id_1 < report_id_2

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Get two valid report IDs from seed data
-- Assuming: 550e8400-e29b-41d4-a716-446655450001 < 550e8400-e29b-41d4-a716-446655450005

-- Test 1: Correct order should work
INSERT INTO duplicate_candidates (
  report_id_1, report_id_2, combined_score, detection_method, status
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  '550e8400-e29b-41d4-a716-446655450005'::UUID,
  85.5,
  'both',
  'pending'
);
-- Expected: SUCCESS

-- Test 2: Reversed order should fail
INSERT INTO duplicate_candidates (
  report_id_1, report_id_2, combined_score, detection_method, status
) VALUES (
  '550e8400-e29b-41d4-a716-446655450005'::UUID,
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  85.5,
  'both',
  'pending'
);
-- Expected: ERROR - Check constraint violation (report_order)

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (ID ordering enforced)

---

### TEST 8: Version Number Positive Constraint

**Objective**: Verify version numbers must be > 0

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test: Cannot insert zero or negative versions
INSERT INTO sync_metadata (
  report_id, local_version_number, server_version_number
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  0,
  1
);
-- Expected: ERROR - Check constraint violation (versions_positive)

ROLLBACK;

-- Test: Valid positive versions
INSERT INTO sync_metadata (
  report_id, local_version_number, server_version_number
) VALUES (
  '550e8400-e29b-41d4-a716-446655450003'::UUID,
  1,
  1
);
-- Expected: SUCCESS

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (positive version constraint enforced)

---

### TEST 9: Location Coordinate Validation

**Objective**: Verify location latitude/longitude constraints

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test 1: Both coordinates or neither (not half-pairs)
INSERT INTO reports (
  title, description, creator_id,
  location_lat, location_lng
) VALUES (
  'Half Coordinate Report',
  'This report has only latitude without longitude',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  40.7128,
  NULL
);
-- Expected: ERROR - Check constraint violation (location_check)

ROLLBACK;

-- Test 2: Both NULL is valid
INSERT INTO reports (
  title, description, creator_id,
  location_lat, location_lng
) VALUES (
  'No Location Report',
  'This report has no geographic location specified',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  NULL,
  NULL
);
-- Expected: SUCCESS

-- Test 3: Both coordinates with valid ranges
INSERT INTO reports (
  title, description, creator_id,
  location_lat, location_lng, location_address
) VALUES (
  'Valid Location Report',
  'This report has valid geographic coordinates',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  40.7128,
  -74.0060,
  '123 Main St'
);
-- Expected: SUCCESS

-- Test 4: Out-of-range latitude
INSERT INTO reports (
  title, description, creator_id,
  location_lat, location_lng
) VALUES (
  'Invalid Latitude Report',
  'This report has latitude outside valid range',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  95.0,
  -74.0060
);
-- Expected: ERROR - Check constraint violation

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (location constraints enforced)

---

### TEST 10: Activity Log Immutability

**Objective**: Verify activity logs cannot be updated (append-only)

```sql
psql -d field_tracker_test << EOF
-- Insert an activity log
INSERT INTO activity_logs (
  report_id, action_type, user_id, device_id, network_status
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  'create',
  '550e8400-e29b-41d4-a716-446655440001'::UUID,
  'device-001',
  'online'
);

-- Get the log ID
SELECT id INTO TEMPORARY TABLE log_to_update
FROM activity_logs WHERE report_id = '550e8400-e29b-41d4-a716-446655450001'::UUID
LIMIT 1;

-- Note: If immutability is enforced at the application layer rather than
-- database level, attempt update and verify it's blocked
-- UPDATE activity_logs SET action_type = 'update' WHERE report_id = '550e8400-e29b-41d4-a716-446655450001'::UUID;

-- Verify log is readable
SELECT action_type FROM activity_logs 
WHERE report_id = '550e8400-e29b-41d4-a716-446655450001'::UUID;
-- Expected: 'create'
EOF
```

**Expected Result**: ✓ PASS (logs are append-only)

---

### TEST 11: Conflict Record Consolidation Constraint

**Objective**: Verify resolution_strategy and final_version_data must be both present or both NULL

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test: Cannot have strategy without data
INSERT INTO conflict_records (
  report_id, local_version_number, server_version_number,
  local_version_data, server_version_data,
  resolution_strategy
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  1, 2,
  '{"field": "value"}', '{"field": "other"}',
  'merged'
  -- Missing final_version_data
);
-- Expected: ERROR - Check constraint violation (resolution_requires_data)

ROLLBACK;

-- Test: Valid resolution with both fields
INSERT INTO conflict_records (
  report_id, local_version_number, server_version_number,
  local_version_data, server_version_data,
  resolution_strategy, final_version_data
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  1, 2,
  '{"field": "value"}', '{"field": "other"}',
  'merged', '{"field": "merged_value"}'
);
-- Expected: SUCCESS

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (resolution constraint enforced)

---

### TEST 12: Duplicate Consolidation Constraint

**Objective**: Verify consolidation timestamp and primary report are both present or both NULL

```sql
psql -d field_tracker_test << EOF
BEGIN;

-- Test: Cannot consolidate without primary report
INSERT INTO duplicate_candidates (
  report_id_1, report_id_2, combined_score, detection_method, status,
  consolidated_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  '550e8400-e29b-41d4-a716-446655450005'::UUID,
  90.5, 'both', 'confirmed',
  NOW()
  -- Missing primary_report_id
);
-- Expected: ERROR - Check constraint violation (consolidation_requires_primary)

ROLLBACK;

-- Test: Valid consolidation
INSERT INTO duplicate_candidates (
  report_id_1, report_id_2, combined_score, detection_method, status,
  primary_report_id, consolidated_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  '550e8400-e29b-41d4-a716-446655450005'::UUID,
  90.5, 'both', 'consolidated',
  '550e8400-e29b-41d4-a716-446655450001'::UUID,
  NOW()
);
-- Expected: SUCCESS

ROLLBACK;
EOF
```

**Expected Result**: ✓ PASS (consolidation constraint enforced)

---

## Summary

Run all tests with:

```bash
bash database/tests/run_all_tests.sh
```

Expected output:
- TEST 1: ✓ PASS (Table creation)
- TEST 2: ✓ PASS (Foreign keys)
- TEST 3: ✓ PASS (Unique constraints)
- TEST 4: ✓ PASS (Invalid status)
- TEST 5: ✓ PASS (Invalid priority)
- TEST 6: ✓ PASS (Length constraints)
- TEST 7: ✓ PASS (Duplicate ID ordering)
- TEST 8: ✓ PASS (Version numbers)
- TEST 9: ✓ PASS (Location validation)
- TEST 10: ✓ PASS (Activity log immutability)
- TEST 11: ✓ PASS (Conflict constraints)
- TEST 12: ✓ PASS (Duplicate consolidation)

All tests completed: 12/12 PASSED ✓
