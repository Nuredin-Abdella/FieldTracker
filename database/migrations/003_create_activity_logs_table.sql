-- Migration: 003_create_activity_logs_table.sql
-- Description: Create immutable activity logs for all report modifications
-- Created: 2024-01-15

CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  action_type VARCHAR(100) NOT NULL CHECK (action_type IN ('create', 'update', 'delete', 'status_change', 'sync', 'duplicate_detection', 'conflict_resolution')),
  
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  device_id VARCHAR(255),
  
  -- Field changes
  field_modified VARCHAR(100),
  old_value TEXT,
  new_value TEXT,
  
  -- Sync-specific data
  sync_id VARCHAR(255),
  sync_duration_ms INT,
  operation_count INT,
  conflict_count INT,
  sync_status VARCHAR(50) CHECK (sync_status IN ('success', 'partial', 'failed')),
  
  -- Duplicate detection data
  detection_method VARCHAR(50) CHECK (detection_method IN ('levenshtein', 'semantic', 'both', NULL)),
  similarity_score NUMERIC(5, 2) CHECK (similarity_score IS NULL OR (similarity_score >= 0 AND similarity_score <= 100)),
  candidate_reports TEXT[],
  
  network_status VARCHAR(50) CHECK (network_status IN ('online', 'offline'))
);

CREATE INDEX idx_activity_logs_report_id ON activity_logs(report_id);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_action_type ON activity_logs(action_type);
CREATE INDEX idx_activity_logs_timestamp ON activity_logs(timestamp DESC);
CREATE INDEX idx_activity_logs_sync_id ON activity_logs(sync_id);
CREATE INDEX idx_activity_logs_report_timestamp ON activity_logs(report_id, timestamp DESC);
