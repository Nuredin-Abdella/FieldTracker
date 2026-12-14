-- ============================================================================
-- FieldTracks Database Schema - Complete SQL Script
-- ============================================================================
-- Run this entire script in Supabase SQL Editor
-- Database: PostgreSQL
-- Version: 1.0.0
-- ============================================================================

-- ============================================================================
-- TABLE 1: USERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  role VARCHAR(50) NOT NULL DEFAULT 'field_worker' CHECK (role IN ('field_worker', 'coordinator', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  device_verification_enabled BOOLEAN NOT NULL DEFAULT false,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT email_lowercase CHECK (email = LOWER(email)),
  CONSTRAINT email_format CHECK (email ~ '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at DESC);

-- ============================================================================
-- TABLE 2: REPORTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  location_address VARCHAR(500),
  
  priority VARCHAR(50) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'assigned', 'in_progress', 'resolved', 'rejected')),
  category VARCHAR(100) NOT NULL CHECK (category IN ('broken_water_point', 'damaged_equipment', 'service_interruption', 'safety_concern', 'maintenance_required')),
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  
  local_version_number INT NOT NULL DEFAULT 1,
  server_version_number INT NOT NULL DEFAULT 1,
  
  creator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_device_id VARCHAR(255),
  created_network_status VARCHAR(50) CHECK (created_network_status IN ('online', 'offline')),
  
  last_modifier_id UUID REFERENCES users(id) ON DELETE SET NULL,
  modified_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  modified_device_id VARCHAR(255),
  
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_by UUID REFERENCES users(id) ON DELETE SET NULL,
  deleted_at TIMESTAMP WITH TIME ZONE,
  deletion_reason TEXT,
  
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT,
  
  duplicate_of_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  
  pending_sync BOOLEAN NOT NULL DEFAULT false,
  conflict_flag BOOLEAN NOT NULL DEFAULT false,
  
  duplicate_warning_acknowledged BOOLEAN NOT NULL DEFAULT false,
  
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

-- ============================================================================
-- TABLE 3: ACTIVITY LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  action_type VARCHAR(100) NOT NULL CHECK (action_type IN ('create', 'update', 'delete', 'status_change', 'sync', 'duplicate_detection', 'conflict_resolution')),
  
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  device_id VARCHAR(255),
  
  field_modified VARCHAR(100),
  old_value TEXT,
  new_value TEXT,
  
  sync_id VARCHAR(255),
  sync_duration_ms INT,
  operation_count INT,
  conflict_count INT,
  sync_status VARCHAR(50) CHECK (sync_status IN ('success', 'partial', 'failed')),
  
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

-- ============================================================================
-- TABLE 4: AUDIT TRAILS
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_trails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  action_type VARCHAR(100) NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  previous_hash VARCHAR(64),
  current_hash VARCHAR(64) NOT NULL,
  
  entry_data JSONB NOT NULL,
  
  tamper_detected BOOLEAN NOT NULL DEFAULT false,
  tamper_alert_sent_at TIMESTAMP WITH TIME ZONE,
  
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

-- ============================================================================
-- TABLE 5: SYNC METADATA
-- ============================================================================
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

-- ============================================================================
-- TABLE 6: CONFLICT RECORDS
-- ============================================================================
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

-- ============================================================================
-- TABLE 7: DUPLICATE CANDIDATES
-- ============================================================================
CREATE TABLE IF NOT EXISTS duplicate_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  report_id_1 UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  report_id_2 UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  levenshtein_score NUMERIC(5, 2) CHECK (levenshtein_score IS NULL OR (levenshtein_score >= 0 AND levenshtein_score <= 100)),
  semantic_score NUMERIC(5, 2) CHECK (semantic_score IS NULL OR (semantic_score >= 0 AND semantic_score <= 100)),
  combined_score NUMERIC(5, 2) NOT NULL CHECK (combined_score >= 0 AND combined_score <= 100),
  
  detection_method VARCHAR(50) NOT NULL CHECK (detection_method IN ('levenshtein', 'semantic', 'both')),
  detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'consolidated')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  
  primary_report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  consolidated_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT report_order CHECK (report_id_1 < report_id_2),
  CONSTRAINT consolidation_requires_primary CHECK ((consolidated_at IS NULL AND primary_report_id IS NULL) OR (consolidated_at IS NOT NULL AND primary_report_id IS NOT NULL))
);

CREATE INDEX idx_duplicate_candidates_report_id_1 ON duplicate_candidates(report_id_1);
CREATE INDEX idx_duplicate_candidates_report_id_2 ON duplicate_candidates(report_id_2);
CREATE INDEX idx_duplicate_candidates_status ON duplicate_candidates(status);
CREATE INDEX idx_duplicate_candidates_combined_score ON duplicate_candidates(combined_score DESC);
CREATE INDEX idx_duplicate_candidates_detected_at ON duplicate_candidates(detected_at DESC);

-- ============================================================================
-- TABLE 8: DEDUPLICATION REQUESTS
-- ============================================================================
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

-- ============================================================================
-- TABLE 9: SESSIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(255) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  device_id VARCHAR(255) NOT NULL,
  device_info JSONB,
  
  refresh_token_hash VARCHAR(64),
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  last_activity_at TIMESTAMP WITH TIME ZONE,
  
  ip_address INET,
  user_agent TEXT
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_sessions_device_id ON sessions(device_id);

-- ============================================================================
-- TABLE 10: PROCESSED OPERATIONS (Sync Idempotency)
-- ============================================================================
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

CREATE INDEX idx_processed_operations_key ON processed_operations(idempotency_key);
CREATE INDEX idx_processed_operations_operation_id ON processed_operations(operation_id);
CREATE INDEX idx_processed_operations_report_id ON processed_operations(report_id);
CREATE INDEX idx_processed_operations_user_id ON processed_operations(user_id);

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
-- All tables and indexes have been created successfully
-- Your FieldTracks database is ready to use!
-- ============================================================================
