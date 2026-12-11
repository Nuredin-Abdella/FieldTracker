# Supabase Database Setup Guide

## Offline Field Issue Tracker - PostgreSQL on Supabase

**Last Updated**: 2024-01-15

This guide walks you through migrating your PostgreSQL database schema to Supabase.

---

## Why Supabase?

✓ **PostgreSQL-based** - Your migrations work without modification
✓ **Free tier** - Generous limits for development
✓ **Built-in Auth** - JWT tokens and auth management
✓ **Real-time** - Realtime subscriptions for sync
✓ **Automatic Backups** - Daily backups included
✓ **Easy Setup** - No server infrastructure needed
✓ **Scalable** - Scales from hobby to production

---

## Step 1: Create Supabase Account

1. Go to https://supabase.com
2. Click "Start your project"
3. Sign up with email or GitHub
4. Verify your email

---

## Step 2: Create a New Project

1. In Supabase dashboard, click "New project"
2. **Project name**: `field-tracker` (or your preferred name)
3. **Database password**: Create a strong password (save this!)
4. **Region**: Choose closest to your location or users
5. Click "Create new project"

**Setup time**: 2-3 minutes while database initializes

---

## Step 3: Get Connection Details

Once project is created:

1. Go to **Settings** → **Database**
2. Find **Connection string** section
3. Copy the connection string (you'll need this)
4. Note the **Host**, **Database**, **Port (5432)**, **User**, **Password**

Connection string format:
```
postgresql://postgres:[YOUR-PASSWORD]@db.project-ref.supabase.co:5432/postgres
```

---

## Step 4: Configure Environment Variables

Update your `.env` file:

```env
# Supabase PostgreSQL Connection
DB_HOST=db.YOUR_PROJECT_REF.supabase.co
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_supabase_password
DB_NAME=postgres
DB_SSL=true

# Or use connection string
DATABASE_URL=postgresql://postgres:password@db.YOUR_PROJECT_REF.supabase.co:5432/postgres?sslmode=require

# Supabase Anon Key (from Settings → API → Project API keys)
SUPABASE_ANON_KEY=your_anon_key

# Supabase Service Role Key (keep this SECRET!)
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

---

## Step 5: Run Your Migrations on Supabase

### Method 1: Using Supabase SQL Editor (Recommended for small migrations)

1. In Supabase dashboard, go to **SQL Editor**
2. Click **"New query"**
3. Copy-paste migration SQL from `database/migrations/001_create_users_table.sql`
4. Click **"Run"**
5. Repeat for migrations 002-009 in order

### Method 2: Using psql (Recommended for all migrations at once)

```bash
# Install PostgreSQL client tools if needed
# Windows: Download from https://www.postgresql.org/download/windows/
# macOS: brew install postgresql
# Linux: apt-get install postgresql-client

# Connect to Supabase and run migrations
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/001_create_users_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/002_create_reports_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/003_create_activity_logs_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/004_create_audit_trails_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/005_create_sync_metadata_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/006_create_conflict_records_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/007_create_duplicate_candidates_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/008_create_deduplication_requests_table.sql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/migrations/009_create_sessions_table.sql
```

Replace:
- `PASSWORD` with your Supabase database password
- `PROJECT_REF` with your Supabase project reference (from connection string)

### Method 3: Using Node.js Script (Automated)

Create `database/deploy-to-supabase.js`:

```javascript
const fs = require('fs');
const { Client } = require('pg');

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function runMigrations() {
  try {
    await client.connect();
    console.log('Connected to Supabase!');

    const migrations = [
      '001_create_users_table.sql',
      '002_create_reports_table.sql',
      '003_create_activity_logs_table.sql',
      '004_create_audit_trails_table.sql',
      '005_create_sync_metadata_table.sql',
      '006_create_conflict_records_table.sql',
      '007_create_duplicate_candidates_table.sql',
      '008_create_deduplication_requests_table.sql',
      '009_create_sessions_table.sql'
    ];

    for (const migration of migrations) {
      console.log(`Running: ${migration}`);
      const sql = fs.readFileSync(`database/migrations/${migration}`, 'utf8');
      await client.query(sql);
      console.log(`✓ ${migration} completed`);
    }

    console.log('\n✓ All migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigrations();
```

Install dependency:
```bash
npm install pg
```

Run migrations:
```bash
node database/deploy-to-supabase.js
```

---

## Step 6: Load Seed Data (Optional)

To populate test data:

```bash
# Using psql
psql postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres -f database/seeds/dev-data.sql

# Or paste in SQL Editor directly
```

---

## Step 7: Verify Installation

In Supabase SQL Editor, run:

```sql
-- Count tables
SELECT count(*) as table_count 
FROM information_schema.tables 
WHERE table_schema = 'public';
-- Should return: 9

-- List all tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check indexes
SELECT count(*) as index_count
FROM pg_indexes
WHERE schemaname = 'public';
-- Should return: 50+
```

---

## Step 8: Configure Supabase Auth (Optional but Recommended)

Supabase includes built-in authentication. To use it:

1. Go to **Authentication** → **Providers**
2. Enable desired providers (Email/Password, Google, etc.)
3. Get your Supabase anon key from **Settings → API → Project API keys**

In your `.env`:
```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=your_anon_key
```

---

## Connecting from Your Backend (Node.js + Express)

### Option 1: Using pg (Node PostgreSQL)

```javascript
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

module.exports = pool;
```

### Option 2: Using Supabase SDK

```bash
npm install @supabase/supabase-js
```

```javascript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Example query
const { data, error } = await supabase
  .from('reports')
  .select('*')
  .eq('status', 'open');

module.exports = supabase;
```

### Option 3: Using TypeORM (Type-safe ORM)

```bash
npm install typeorm reflect-metadata
```

---

## Connecting from Your Frontend (React)

### Option 1: Using Supabase SDK (Recommended)

```bash
npm install @supabase/supabase-js
```

```javascript
// src/services/supabase.ts
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);
```

```javascript
// Use in your component
import { supabase } from '../services/supabase';

const { data: reports, error } = await supabase
  .from('reports')
  .select('*')
  .eq('creator_id', userId);
```

### Option 2: Using REST API

```javascript
// Direct HTTP requests (no SDK needed)
const response = await fetch(
  'https://YOUR_PROJECT_REF.supabase.co/rest/v1/reports?select=*&status=eq.open',
  {
    headers: {
      'Authorization': `Bearer ${anon_key}`,
      'apikey': anon_key
    }
  }
);

const reports = await response.json();
```

---

## Real-time Subscriptions (Offline Sync)

Supabase supports real-time subscriptions perfect for your sync:

```javascript
// Subscribe to changes
const subscription = supabase
  .from('reports')
  .on('*', (payload) => {
    console.log('Change received!', payload);
    // Handle sync updates
  })
  .subscribe();

// Unsubscribe when done
subscription.unsubscribe();
```

---

## Backups and Security

### Automatic Backups

Supabase automatically backs up your database daily. To restore:

1. Go to **Settings → Backups**
2. Click "Restore" on desired backup
3. Wait for restoration (5-15 minutes)

### Security Best Practices

1. **Never commit secrets** to version control:
   ```bash
   # Add to .gitignore
   .env
   .env.local
   ```

2. **Use different keys for different environments**:
   - Development: Use `SUPABASE_ANON_KEY` (public)
   - Backend: Use `SUPABASE_SERVICE_ROLE_KEY` (private)
   - Frontend: Use `SUPABASE_ANON_KEY` only

3. **Enable Row-Level Security (RLS)**:
   - Go to **Authentication → Policies**
   - Create policies for field_worker and coordinator roles

4. **Enable SSL** (always enabled on Supabase)

---

## Monitoring and Performance

### View Database Activity

**Settings → Database → Statistics**:
- Query performance
- Connection count
- Database size

### Enable Slow Query Log

```sql
-- In SQL Editor
ALTER SYSTEM SET log_min_duration_statement = 1000;  -- Log queries > 1 second
SELECT pg_reload_conf();
```

View logs in **Settings → Logs**

---

## Common Issues and Solutions

### Issue: Connection timeout

**Solution**: Ensure SSL is enabled:
```env
DATABASE_URL=postgresql://...?sslmode=require
```

### Issue: "password authentication failed"

**Solution**: Check password doesn't contain special characters. If it does, URL-encode it:
- `@` → `%40`
- `#` → `%23`
- etc.

### Issue: Migrations fail on custom types

**Solution**: Supabase may not support all custom PostgreSQL types. Use standard types instead.

### Issue: Can't connect from local machine

**Solution**: 
1. Verify firewall allows port 5432
2. Check IP isn't blocked in Supabase settings
3. Try accessing via Supabase dashboard first to verify connectivity

---

## Pricing (Free Tier Generous Enough for MVP)

| Metric | Free Tier | Included |
|--------|-----------|----------|
| Database size | 500 MB | ✓ |
| Monthly users | 50,000 | ✓ |
| API calls | Unlimited | ✓ |
| Connections | 10 | ✓ |
| Backups | Daily | ✓ |

Upgrade to paid plan when you exceed limits.

---

## Environment-Specific Setup

### Development (.env.local)
```env
DATABASE_URL=postgresql://postgres:password@db.dev.supabase.co:5432/postgres?sslmode=require
NODE_ENV=development
```

### Testing (.env.test)
```env
DATABASE_URL=postgresql://postgres:password@db.test.supabase.co:5432/postgres?sslmode=require
NODE_ENV=test
```

### Production (.env.production)
```env
DATABASE_URL=postgresql://postgres:password@db.prod.supabase.co:5432/postgres?sslmode=require
NODE_ENV=production
```

---

## Next Steps

1. Create Supabase account
2. Create project
3. Run migrations
4. Update `.env` with connection details
5. Test connection with SQL queries
6. Connect backend (Express)
7. Connect frontend (React)
8. Enable real-time subscriptions for sync

---

## Supabase Resources

- **Docs**: https://supabase.com/docs
- **Dashboard**: https://app.supabase.com
- **Community**: https://discord.supabase.io
- **Status**: https://status.supabase.com

---

**You're all set! Your database is now on Supabase.**
