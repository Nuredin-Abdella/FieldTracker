-- Migration: 008_create_deduplication_requests_table.sql
-- Description: Track deduplication consolidation requests and their status
-- Created: 2024-01-15

CREATE TABLE IF NOT EXISTS deduplication_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  primary_report_id UUID NOT NULL REFERENCES reports(id) ON DELETE RESTRICT,
  secondary_report_ids UUID[] NOT NULL,
  
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  
  merged_data JSONB,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  error_message TEXT
);

CREATE INDEX idx_deduplication_requests_primary_report_id ON deduplication_requests(primary_report_id);
CREATE INDEX idx_deduplication_requests_status ON deduplication_requests(status);
CREATE INDEX idx_deduplication_requests_created_at ON deduplication_requests(created_at DESC);
