-- Migration: 002_create_reports_table.sql
-- Description: Create the reports table with versioning, tracking, and sync metadata
-- Created: 2024-01-15

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  
  -- Location data
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  location_address VARCHAR(500),
  
  -- Priority and status
  priority VARCHAR(50) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status VARCHAR(50) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'duplicate', 'invalid')),
  category VARCHAR(100),
  
  -- Versioning
  local_version_number INT NOT NULL DEFAULT 1,
  server_version_number INT NOT NULL DEFAULT 1,
  
  -- Ownership and tracking
  creator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_device_id VARCHAR(255),
  created_network_status VARCHAR(50) CHECK (created_network_status IN ('online', 'offline')),
  
  -- Modifications
  last_modifier_id UUID REFERENCES users(id) ON DELETE SET NULL,
  modified_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  modified_device_id VARCHAR(255),
  
  -- Soft delete
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_by UUID REFERENCES users(id) ON DELETE SET NULL,
  deleted_at TIMESTAMP WITH TIME ZONE,
  deletion_reason TEXT,
  
  -- Resolution tracking
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT,
  
  -- Duplicate tracking
  duplicate_of_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  
  -- Sync metadata
  pending_sync BOOLEAN NOT NULL DEFAULT false,
  conflict_flag BOOLEAN NOT NULL DEFAULT false,
  
  -- Duplicate warning acknowledgment
  duplicate_warning_acknowledged BOOLEAN NOT NULL DEFAULT false,
  
  -- Constraints
  CONSTRAINT title_length CHECK (length(title) >= 10 AND length(title) <= 200),
  CONSTRAINT description_length CHECK (length(description) >= 20 AND length(description) <= 2000),
  CONSTRAINT location_check CHECK ((location_lat IS NULL AND location_lng IS NULL) OR (location_lat IS NOT NULL AND location_lng IS NOT NULL AND location_lat BETWEEN -90 AND 90 AND location_lng BETWEEN -180 AND 180))
);

CREATE INDEX idx_reports_creator_id ON reports(creator_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_created_at ON reports(created_at DESC);
CREATE INDEX idx_reports_is_deleted ON reports(is_deleted);
CREATE INDEX idx_reports_duplicate_of_id ON reports(duplicate_of_id);
CREATE INDEX idx_reports_conflict_flag ON reports(conflict_flag);
CREATE INDEX idx_reports_pending_sync ON reports(pending_sync);
CREATE INDEX idx_reports_creator_status_created ON reports(creator_id, status, created_at DESC);
CREATE INDEX idx_reports_modified_at ON reports(modified_at DESC);
