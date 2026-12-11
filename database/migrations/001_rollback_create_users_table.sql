-- Rollback: 001_create_users_table.sql
-- Description: Drop the users table and related indexes

DROP TABLE IF EXISTS users CASCADE;
