-- Supabase Migration: Update status and category for FieldTracks
-- Created: 2024-01-15
-- Description: Migrate reports table to new status workflow and category system

-- Step 1: Update status enum to include new workflow states
-- Drop old constraint
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_status_check;

-- Add new constraint with updated statuses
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
UPDATE reports 
SET category = 'maintenance_required' 
WHERE category IS NULL OR category = '';

ALTER TABLE reports ALTER COLUMN category SET NOT NULL;

-- Step 4: Migrate existing statuses
UPDATE reports 
SET status = 'submitted' 
WHERE status = 'open';

UPDATE reports 
SET status = 'rejected' 
WHERE status = 'invalid' OR status = 'duplicate';

-- Step 5: Create performance indexes
CREATE INDEX IF NOT EXISTS idx_reports_category ON reports(category);
CREATE INDEX IF NOT EXISTS idx_reports_status_category ON reports(status, category);
CREATE INDEX IF NOT EXISTS idx_reports_pending_sync ON reports(pending_sync) WHERE pending_sync = true;
CREATE INDEX IF NOT EXISTS idx_reports_conflict_flag ON reports(conflict_flag) WHERE conflict_flag = true;

-- Step 6: Verify migration
-- SELECT status, COUNT(*) FROM reports GROUP BY status;
-- SELECT category, COUNT(*) FROM reports GROUP BY category;
