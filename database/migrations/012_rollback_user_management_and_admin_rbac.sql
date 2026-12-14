-- Rollback Migration: 012_rollback_user_management_and_admin_rbac.sql
-- Description: Safely revert migration 012 schema additions

DROP TABLE IF EXISTS system_settings;
DROP TABLE IF EXISTS admin_activity_logs;
DROP TABLE IF EXISTS account_status_history;

DROP INDEX IF EXISTS idx_users_role_status;
DROP INDEX IF EXISTS idx_users_account_status;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_account_status_check;
ALTER TABLE users DROP COLUMN IF EXISTS suspension_reason;
ALTER TABLE users DROP COLUMN IF EXISTS suspended_at;
ALTER TABLE users DROP COLUMN IF EXISTS suspended_by;
ALTER TABLE users DROP COLUMN IF EXISTS rejection_reason;
ALTER TABLE users DROP COLUMN IF EXISTS rejected_at;
ALTER TABLE users DROP COLUMN IF EXISTS rejected_by;
ALTER TABLE users DROP COLUMN IF EXISTS approved_at;
ALTER TABLE users DROP COLUMN IF EXISTS approved_by;
ALTER TABLE users DROP COLUMN IF EXISTS must_change_password;
ALTER TABLE users DROP COLUMN IF EXISTS account_status;
ALTER TABLE users DROP COLUMN IF EXISTS phone_number;
