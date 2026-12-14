-- Migration: 011_add_idempotency_and_assignment.sql
-- Description: Add processed_operations table for database-level sync idempotency
--              and add optional assigned_to column to reports.
-- Safe & additive: Does not drop or delete existing tables or data.

CREATE TABLE IF NOT EXISTS processed_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key VARCHAR(255) NOT NULL UNIQUE,
  operation_id UUID UNIQUE,
  report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  operation_type VARCHAR(50) NOT NULL CHECK (operation_type IN ('create', 'update', 'delete')),
  result_status VARCHAR(50) NOT NULL CHECK (result_status IN ('success', 'conflict', 'failure')),
  server_version INT,
  response_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_processed_operations_key ON processed_operations(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_processed_operations_operation_id ON processed_operations(operation_id);
CREATE INDEX IF NOT EXISTS idx_processed_operations_report_id ON processed_operations(report_id);
CREATE INDEX IF NOT EXISTS idx_processed_operations_user_id ON processed_operations(user_id);

ALTER TABLE reports ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_reports_assigned_to ON reports(assigned_to);
