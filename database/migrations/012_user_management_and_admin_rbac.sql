-- Migration: 012_user_management_and_admin_rbac.sql
-- Description: Add account statuses, approval/suspension metadata, phone number,
--              must_change_password flag, account_status_history, admin_activity_logs,
--              and system_settings tables without modifying or deleting existing records.

-- 1. Extend users table safely
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status VARCHAR(20) NOT NULL DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rejected_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspension_reason TEXT;

-- Ensure account_status CHECK constraint exists
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_account_status_check;
ALTER TABLE users ADD CONSTRAINT users_account_status_check
  CHECK (account_status IN ('pending', 'active', 'rejected', 'suspended'));

-- Sync existing deactivated users to suspended status (preserve active users as active)
UPDATE users
SET account_status = 'suspended'
WHERE is_active = false AND account_status = 'active';

CREATE INDEX IF NOT EXISTS idx_users_account_status ON users(account_status);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, account_status);

-- 2. Account Status History table
CREATE TABLE IF NOT EXISTS account_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  previous_status VARCHAR(20) CHECK (previous_status IS NULL OR previous_status IN ('pending', 'active', 'rejected', 'suspended')),
  new_status VARCHAR(20) NOT NULL CHECK (new_status IN ('pending', 'active', 'rejected', 'suspended')),
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_account_status_history_user_id ON account_status_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_account_status_history_created_at ON account_status_history(created_at DESC);

-- 3. Administrative Activity Logs table
CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  target_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action_type VARCHAR(100) NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_actor_id ON admin_activity_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_target_user_id ON admin_activity_logs(target_user_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_action_type ON admin_activity_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_created_at ON admin_activity_logs(created_at DESC);

-- 4. Administrative / System Settings table
CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value JSONB NOT NULL,
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO system_settings (setting_key, setting_value) VALUES
  ('registration_policy', '{"publicRegistrationEnabled": true, "requireAdminApproval": true, "allowedPublicRole": "field_worker"}'::jsonb),
  ('security_policy', '{"minPasswordLength": 8, "requireTemporaryPasswordChange": true}'::jsonb),
  ('sync_policy', '{"maxBatchSize": 1000, "autoSyncEnabled": true}'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;
