# FieldTracks Supabase Setup Guide

## 1. Apply Database Migration

### Via Supabase Dashboard
1. Go to your Supabase project
2. Click on "SQL Editor"
3. Click "New Query"
4. Copy and paste the contents of `database/migrations/010_update_status_and_category.sql`
5. Click "Run"
6. Verify: Check that query completes without errors

### Via Supabase CLI
```bash
supabase migration up
```

## 2. Verify Migration Applied

In SQL Editor, run:
```sql
-- Check status values
SELECT DISTINCT status FROM reports;
-- Should return: draft, submitted, assigned, in_progress, resolved, rejected

-- Check categories
SELECT DISTINCT category FROM reports;
-- Should return: broken_water_point, damaged_equipment, service_interruption, safety_concern, maintenance_required

-- Check indexes
SELECT * FROM pg_indexes WHERE tablename = 'reports' AND indexname LIKE 'idx_reports_%';
```

## 3. Frontend Configuration

No changes needed - Supabase is already configured in the project via:
- `frontend/src/services/api.js` - API client
- Environment variables in `.env` files

## 4. Enable Real-time Updates (Optional)

For real-time sync status updates:

```javascript
// In your component
import { useEffect } from 'react';
import { supabase } from '../services/supabaseClient';

useEffect(() => {
  const subscription = supabase
    .from('reports')
    .on('*', payload => {
      console.log('Report updated:', payload);
      // Update UI
    })
    .subscribe();

  return () => subscription.unsubscribe();
}, []);
```

## 5. Verify Connection

Test API endpoint in terminal:
```bash
curl -X POST http://localhost:5173/api/sync \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"operations": []}'
```

Should return: `{"success": true, "data": {"syncId": "...", "processedCount": 0, ...}}`

## 6. Known Supabase Considerations

1. **UUID Generation**: Supabase uses `gen_random_uuid()` - already configured
2. **Timestamps**: Use `TIMESTAMP WITH TIME ZONE` - already configured
3. **RLS Policies**: Configure Row Level Security for user data isolation
4. **Soft Deletes**: `is_deleted` flag is used instead of hard deletes

## 7. RLS Setup (Recommended)

```sql
-- Enable RLS on reports table
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Users can see their own reports
CREATE POLICY "Users can view own reports"
  ON reports FOR SELECT
  USING (creator_id = auth.uid());

-- Coordinators and admins can see all reports
CREATE POLICY "Coordinators can view all reports"
  ON reports FOR SELECT
  USING (
    (SELECT role FROM users WHERE id = auth.uid()) IN ('coordinator', 'admin')
  );

-- Users can create reports
CREATE POLICY "Users can create reports"
  ON reports FOR INSERT
  WITH CHECK (creator_id = auth.uid());
```

## 8. Environment Variables

Ensure your `.env` files have:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_key
```

---

**Next**: Run frontend to verify all changes are working correctly.
