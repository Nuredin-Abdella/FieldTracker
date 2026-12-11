-- Migration: 006_create_conflict_records_table.sql
-- Description: Track conflicts detected during synchronization
-- Created: 2024-01-15

CREATE TABLE IF NOT EXISTS conflict_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  local_version_number INT NOT NULL,
  server_version_number INT NOT NULL,
  
  local_version_data JSONB NOT NULL,
  server_version_data JSONB NOT NULL,
  ancestor_version_data JSONB,
  
  resolution_strategy VARCHAR(50) CHECK (resolution_strategy IN ('local_wins', 'server_wins', 'merged', 'manual_review', NULL)),
  resolved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMP WITH TIME ZONE,
  
  final_version_number INT,
  final_version_data JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'escalated')),
  
  CONSTRAINT resolution_requires_data CHECK (
    (resolution_strategy IS NULL AND final_version_data IS NULL) OR 
    (resolution_strategy IS NOT NULL AND final_version_data IS NOT NULL)
  )
);

CREATE INDEX idx_conflict_records_report_id ON conflict_records(report_id);
CREATE INDEX idx_conflict_records_status ON conflict_records(status);
CREATE INDEX idx_conflict_records_created_at ON conflict_records(created_at DESC);
CREATE INDEX idx_conflict_records_resolved_at ON conflict_records(resolved_at);
