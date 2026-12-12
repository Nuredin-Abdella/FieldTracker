-- Migration: 010_update_status_and_category.sql
-- Description: Update status enum and add category constraints to align with requirements
-- Created: 2024-01-15
-- Dependencies: 002_create_reports_table.sql

-- Step 1: Update status enum to include new workflow states
-- (draft, submitted, assigned, in_progress, resolved, rejected)
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_status_check;
ALTER TABLE reports ADD CONSTRAINT reports_status_check 
  CHECK (status IN ('draft', 'submitted', 'assigned', 'in_progress', 'resolved', 'rejected'));

-- Step 2: Add category constraint with valid infrastructure types
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_category_check;
ALTER TABLE reports ADD CONSTRAINT reports_category_check 
  CHECK (category IN (
    'broken_water_point',
    'damaged_equipment', 
    'service_interruption',
    'safety_concern',
    'maintenance_required'
  ));

-- Step 3: Make category field NOT NULL (required field)
-- First, update any existing NULL values to a default
UPDATE reports 
SET category = 'maintenance_required' 
WHERE category IS NULL;

-- Then add NOT NULL constraint
ALTER TABLE reports ALTER COLUMN category SET NOT NULL;

-- Step 4: Update any existing "open" status to "submitted" (migration from old status)
UPDATE reports 
SET status = 'submitted' 
WHERE status = 'open';

-- Step 5: Update any existing "invalid" status to "rejected" (migration from old status)
UPDATE reports 
SET status = 'rejected' 
WHERE status = 'invalid';

-- Step 6: Create index on category for filtering performance
CREATE INDEX IF NOT EXISTS idx_reports_category ON reports(category);

-- Step 7: Create composite index for status + category filtering
CREATE INDEX IF NOT EXISTS idx_reports_status_category ON reports(status, category);

-- Verification queries (commented out for production):
-- SELECT status, COUNT(*) FROM reports GROUP BY status;
-- SELECT category, COUNT(*) FROM reports GROUP BY category;

-- Rollback procedure (if needed):
-- ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_status_check;
-- ALTER TABLE reports ADD CONSTRAINT reports_status_check 
--   CHECK (status IN ('open', 'in_progress', 'resolved', 'duplicate', 'invalid'));
-- ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_category_check;
-- ALTER TABLE reports ALTER COLUMN category DROP NOT NULL;
-- DROP INDEX IF EXISTS idx_reports_category;
-- DROP INDEX IF EXISTS idx_reports_status_category;
