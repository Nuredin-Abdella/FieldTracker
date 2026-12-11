-- Migration: 004_create_audit_trails_table.sql
-- Description: Create immutable audit trail with hash chain for tamper detection
-- Created: 2024-01-15

CREATE TABLE IF NOT EXISTS audit_trails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  action_type VARCHAR(100) NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  -- Immutable hash chain for tamper detection
  previous_hash VARCHAR(64),
  current_hash VARCHAR(64) NOT NULL,
  
  entry_data JSONB NOT NULL,
  
  tamper_detected BOOLEAN NOT NULL DEFAULT false,
  tamper_alert_sent_at TIMESTAMP WITH TIME ZONE,
  
  -- Retention policy
  can_be_deleted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '7 days'),
  deletion_requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
  deletion_approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  deletion_reason TEXT,
  
  CONSTRAINT hash_length CHECK (length(current_hash) = 64)
);

CREATE INDEX idx_audit_trails_report_id ON audit_trails(report_id);
CREATE INDEX idx_audit_trails_user_id ON audit_trails(user_id);
CREATE INDEX idx_audit_trails_timestamp ON audit_trails(timestamp DESC);
CREATE INDEX idx_audit_trails_tamper_detected ON audit_trails(tamper_detected);
CREATE INDEX idx_audit_trails_action_type ON audit_trails(action_type);
CREATE INDEX idx_audit_trails_report_hash_chain ON audit_trails(report_id, current_hash);
