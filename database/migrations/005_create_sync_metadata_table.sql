-- Migration: 005_create_sync_metadata_table.sql
-- Description: Track version history and synchronization state for each report
-- Created: 2024-01-15

CREATE TABLE IF NOT EXISTS sync_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL UNIQUE REFERENCES reports(id) ON DELETE CASCADE,
  
  local_version_number INT NOT NULL DEFAULT 1,
  server_version_number INT NOT NULL DEFAULT 1,
  common_ancestor_version INT,
  
  last_sync_at TIMESTAMP WITH TIME ZONE,
  last_sync_device_id VARCHAR(255),
  
  pending_sync BOOLEAN NOT NULL DEFAULT false,
  sync_attempt_count INT NOT NULL DEFAULT 0,
  
  next_retry_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT versions_positive CHECK (local_version_number > 0 AND server_version_number > 0)
);

CREATE INDEX idx_sync_metadata_report_id ON sync_metadata(report_id);
CREATE INDEX idx_sync_metadata_pending_sync ON sync_metadata(pending_sync);
CREATE INDEX idx_sync_metadata_last_sync_at ON sync_metadata(last_sync_at DESC);
CREATE INDEX idx_sync_metadata_next_retry_at ON sync_metadata(next_retry_at);
