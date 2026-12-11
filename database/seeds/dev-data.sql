-- Seed Data: dev-data.sql
-- Description: Development seed data for testing
-- Note: These are test/development values only. Production data should be loaded separately.

-- Seed users (passwords hashed with bcrypt, using common test passwords)
-- Password: field123 -> \\\... (truncated for brevity)
-- Password: coord123 -> \\\... (truncated for brevity)

INSERT INTO users (id, email, first_name, last_name, role, is_active, created_at) VALUES
  ('550e8400-e29b-41d4-a716-446655440001'::UUID, 'worker1@example.com', 'John', 'Doe', 'field_worker', true, NOW() - INTERVAL '90 days'),
  ('550e8400-e29b-41d4-a716-446655440002'::UUID, 'worker2@example.com', 'Jane', 'Smith', 'field_worker', true, NOW() - INTERVAL '60 days'),
  ('550e8400-e29b-41d4-a716-446655440003'::UUID, 'coordinator1@example.com', 'Bob', 'Johnson', 'coordinator', true, NOW() - INTERVAL '120 days'),
  ('550e8400-e29b-41d4-a716-446655440004'::UUID, 'admin@example.com', 'Alice', 'Williams', 'admin', true, NOW() - INTERVAL '150 days')
ON CONFLICT (email) DO NOTHING;

-- Seed reports with various statuses
INSERT INTO reports (
  id, title, description, location_lat, location_lng, location_address,
  priority, status, category, creator_id, created_device_id, created_network_status,
  server_version_number, local_version_number, created_at
) VALUES
  -- Open reports
  ('550e8400-e29b-41d4-a716-446655450001'::UUID, 'Water pipe burst in Field A', 
   'Large water pipe burst discovered near irrigation system in field A. Approximately 2 inches in diameter. Water is pooling around the base.', 
   40.7128, -74.0060, '123 Field Road, Springfield, IL', 'high', 'open', 'infrastructure', 
   '550e8400-e29b-41d4-a716-446655440001'::UUID, 'device-001', 'online', 1, 1, NOW() - INTERVAL '30 days'),
  
  ('550e8400-e29b-41d4-a716-446655450002'::UUID, 'Damaged fence section at boundary', 
   'Post 12 at northeast boundary has fallen. Fence wire is broken and needs replacement. Cattle could escape.', 
   40.7135, -74.0050, '125 Field Road, Springfield, IL', 'medium', 'open', 'infrastructure', 
   '550e8400-e29b-41d4-a716-446655440002'::UUID, 'device-002', 'offline', 1, 1, NOW() - INTERVAL '20 days'),
  
  -- In progress reports
  ('550e8400-e29b-41d4-a716-446655450003'::UUID, 'Soil contamination suspected', 
   'Discolored soil patch discovered in northwest section. Needs investigation and testing.', 
   40.7140, -74.0045, '127 Field Road, Springfield, IL', 'critical', 'in_progress', 'environmental', 
   '550e8400-e29b-41d4-a716-446655440001'::UUID, 'device-001', 'online', 1, 1, NOW() - INTERVAL '15 days'),
  
  -- Resolved reports
  ('550e8400-e29b-41d4-a716-446655450004'::UUID, 'Repair power line connection', 
   'Loose connection on main power line causing intermittent outages. Repaired and tested.', 
   40.7145, -74.0040, '129 Field Road, Springfield, IL', 'high', 'resolved', 'utilities', 
   '550e8400-e29b-41d4-a716-446655440002'::UUID, 'device-002', 'online', 2, 1, NOW() - INTERVAL '45 days',
   CURRENT_TIMESTAMP, '550e8400-e29b-41d4-a716-446655440003'::UUID, NOW() - INTERVAL '10 days', 'Fixed by maintenance team'),
  
  -- Duplicate reports (testing duplicate detection)
  ('550e8400-e29b-41d4-a716-446655450005'::UUID, 'Water pipe failure in Field A', 
   'Burst water pipe discovered near irrigation system. Similar to previous report but with slightly different wording.', 
   40.7127, -74.0061, '123 Field Road, Springfield, IL', 'high', 'duplicate', 'infrastructure', 
   '550e8400-e29b-41d4-a716-446655440002'::UUID, 'device-002', 'offline', 1, 1, NOW() - INTERVAL '28 days',
   NULL, NULL, NULL, NULL, NULL, NULL, '550e8400-e29b-41d4-a716-446655450001'::UUID)
ON CONFLICT (id) DO NOTHING;

-- Seed activity logs
INSERT INTO activity_logs (
  id, report_id, action_type, user_id, device_id, timestamp, network_status
) VALUES
  ('550e8400-e29b-41d4-a716-446655460001'::UUID, '550e8400-e29b-41d4-a716-446655450001'::UUID, 'create', 
   '550e8400-e29b-41d4-a716-446655440001'::UUID, 'device-001', NOW() - INTERVAL '30 days', 'online'),
  
  ('550e8400-e29b-41d4-a716-446655460002'::UUID, '550e8400-e29b-41d4-a716-446655450003'::UUID, 'status_change', 
   '550e8400-e29b-41d4-a716-446655440003'::UUID, 'device-003', NOW() - INTERVAL '14 days', 'online'),
  
  ('550e8400-e29b-41d4-a716-446655460003'::UUID, '550e8400-e29b-41d4-a716-446655450004'::UUID, 'status_change', 
   '550e8400-e29b-41d4-a716-446655440003'::UUID, 'device-003', NOW() - INTERVAL '10 days', 'online')
ON CONFLICT (id) DO NOTHING;

-- Seed sync metadata
INSERT INTO sync_metadata (
  id, report_id, local_version_number, server_version_number, 
  last_sync_at, pending_sync
) VALUES
  ('550e8400-e29b-41d4-a716-446655470001'::UUID, '550e8400-e29b-41d4-a716-446655450001'::UUID, 1, 1, NOW() - INTERVAL '1 day', false),
  ('550e8400-e29b-41d4-a716-446655470002'::UUID, '550e8400-e29b-41d4-a716-446655450002'::UUID, 1, 1, NOW() - INTERVAL '2 days', false),
  ('550e8400-e29b-41d4-a716-446655470003'::UUID, '550e8400-e29b-41d4-a716-446655450003'::UUID, 1, 1, NOW() - INTERVAL '12 hours', true)
ON CONFLICT (report_id) DO NOTHING;

-- Seed duplicate candidates (for testing duplicate detection)
INSERT INTO duplicate_candidates (
  id, report_id_1, report_id_2, levenshtein_score, semantic_score, 
  combined_score, detection_method, status
) VALUES
  ('550e8400-e29b-41d4-a716-446655480001'::UUID, 
   '550e8400-e29b-41d4-a716-446655450001'::UUID, 
   '550e8400-e29b-41d4-a716-446655450005'::UUID, 
   92, 88, 90, 'both', 'confirmed')
ON CONFLICT DO NOTHING;
