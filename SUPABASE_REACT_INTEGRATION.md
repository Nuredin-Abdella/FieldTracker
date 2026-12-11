# Supabase + React Integration Guide

## Offline Field Issue Tracker - Frontend Integration

This guide shows how to integrate Supabase with your React + Vite frontend.

---

## Installation

```bash
npm install @supabase/supabase-js @supabase/auth-helpers-react
```

---

## Setup Supabase Client

Create `src/services/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

Create `src/services/authService.ts`:

```typescript
import { supabase } from './supabase';

export const authService = {
  // Sign up
  async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });
    return { data, error };
  },

  // Sign in
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    return { data, error };
  },

  // Sign out
  async signOut() {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  // Get current user
  async getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();
    return { data: data?.user, error };
  },

  // Reset password
  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error };
  }
};
```

---

## Setup Report Service

Create `src/services/reportService.ts`:

```typescript
import { supabase } from './supabase';

export const reportService = {
  // Create report
  async createReport(report: any) {
    const { data, error } = await supabase
      .from('reports')
      .insert([report])
      .select();
    return { data, error };
  },

  // Get single report
  async getReport(id: string) {
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .eq('id', id)
      .single();
    return { data, error };
  },

  // List reports with filters
  async listReports(filters?: any) {
    let query = supabase
      .from('reports')
      .select('*')
      .eq('is_deleted', false);

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.creator_id) {
      query = query.eq('creator_id', filters.creator_id);
    }
    if (filters?.priority) {
      query = query.eq('priority', filters.priority);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    return { data, error };
  },

  // Update report
  async updateReport(id: string, updates: any) {
    const { data, error } = await supabase
      .from('reports')
      .update(updates)
      .eq('id', id)
      .select();
    return { data, error };
  },

  // Delete report (soft delete)
  async deleteReport(id: string, reason: string) {
    const { data, error } = await supabase
      .from('reports')
      .update({
        is_deleted: true,
        deleted_at: new Date().toISOString(),
        deletion_reason: reason
      })
      .eq('id', id)
      .select();
    return { data, error };
  },

  // Get activity log
  async getActivityLog(reportId: string) {
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .eq('report_id', reportId)
      .order('timestamp', { ascending: false });
    return { data, error };
  }
};
```

---

## Setup Offline Sync Service

Create `src/services/offlineSyncService.ts`:

```typescript
import { supabase } from './supabase';
import { dexieService } from './dexieService';

export const offlineSyncService = {
  // Check if online
  isOnline() {
    return navigator.onLine;
  },

  // Listen for online/offline changes
  onNetworkChange(callback: (isOnline: boolean) => void) {
    window.addEventListener('online', () => callback(true));
    window.addEventListener('offline', () => callback(false));
    return () => {
      window.removeEventListener('online', () => callback(true));
      window.removeEventListener('offline', () => callback(false));
    };
  },

  // Sync pending operations
  async syncPendingOperations() {
    if (!this.isOnline()) {
      console.log('Offline - skipping sync');
      return;
    }

    try {
      const operations = await dexieService.getQueuedOperations();
      
      for (const op of operations) {
        try {
          if (op.type === 'create') {
            await supabase.from('reports').insert([op.data]);
          } else if (op.type === 'update') {
            await supabase
              .from('reports')
              .update(op.data)
              .eq('id', op.reportId);
          } else if (op.type === 'delete') {
            await supabase
              .from('reports')
              .update({ is_deleted: true, deleted_at: new Date().toISOString() })
              .eq('id', op.reportId);
          }

          await dexieService.removeFromQueue(op.id);
        } catch (error) {
          console.error('Failed to sync operation:', error);
        }
      }

      console.log('Sync completed');
    } catch (error) {
      console.error('Sync failed:', error);
    }
  },

  // Subscribe to real-time changes
  subscribeToReports(callback: (payload: any) => void) {
    const subscription = supabase
      .from('reports')
      .on('*', (payload) => {
        callback(payload);
      })
      .subscribe();

    return () => subscription.unsubscribe();
  }
};
```

---

## Update Environment Variables

Create `src/.env.example`:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_public_anon_key
```

Copy to `.env.local` and update with your Supabase credentials.

---

## Example Component: Login

Create `src/components/auth/LoginForm.tsx`:

```tsx
import { useState } from 'react';
import { authService } from '../../services/authService';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error } = await authService.signIn(email, password);

    if (error) {
      setError(error.message);
    } else {
      // Redirect to dashboard
      window.location.href = '/dashboard';
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <div className="error">{error}</div>}
      <button type="submit" disabled={loading}>
        {loading ? 'Loading...' : 'Sign In'}
      </button>
    </form>
  );
}
```

---

## Example Component: Report List

Create `src/components/reports/ReportList.tsx`:

```tsx
import { useState, useEffect } from 'react';
import { reportService } from '../../services/reportService';

export function ReportList() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    const { data, error } = await reportService.listReports();

    if (error) {
      setError(error.message);
    } else {
      setReports(data || []);
    }

    setLoading(false);
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h1>Reports</h1>
      <button onClick={loadReports}>Refresh</button>
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr key={report.id}>
              <td>{report.title}</td>
              <td>{report.status}</td>
              <td>{report.priority}</td>
              <td>{new Date(report.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## Setup Network Status Monitoring

Create `src/hooks/useNetworkStatus.ts`:

```typescript
import { useState, useEffect } from 'react';
import { offlineSyncService } from '../services/offlineSyncService';

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const unsubscribe = offlineSyncService.onNetworkChange((online) => {
      setIsOnline(online);

      if (online) {
        // Sync when coming back online
        offlineSyncService.syncPendingOperations();
      }
    });

    return unsubscribe;
  }, []);

  return isOnline;
}
```

Use in component:

```tsx
import { useNetworkStatus } from '../hooks/useNetworkStatus';

export function ReportForm() {
  const isOnline = useNetworkStatus();

  return (
    <div>
      {!isOnline && (
        <div className="warning">
          ⚠️ You''re offline. Changes will be synced when you''re back online.
        </div>
      )}
      {/* Form content */}
    </div>
  );
}
```

---

## Row-Level Security (RLS)

For security, enable Row-Level Security:

1. In Supabase dashboard, go to **SQL Editor**
2. Run:

```sql
-- Enable RLS on reports table
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Policy for field workers: can only see own reports
CREATE POLICY "Users can view own reports"
  ON reports
  FOR SELECT
  USING (auth.uid()::text = creator_id::text OR current_user_role() = 'admin');

-- Policy for coordinators: can see all reports
CREATE POLICY "Coordinators view all reports"
  ON reports
  FOR SELECT
  USING (current_user_role() = 'coordinator' OR current_user_role() = 'admin');

-- Policy for creating reports
CREATE POLICY "Users can create reports"
  ON reports
  FOR INSERT
  WITH CHECK (auth.uid()::text = creator_id::text);
```

---

## Deployment

### Build for Production

```bash
npm run build
```

### Deploy to Vercel (Recommended)

```bash
npm install -g vercel
vercel
```

Set environment variables:
1. Go to Vercel project settings
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Redeploy

---

## Testing Offline Functionality

In browser DevTools:

1. Go to **Network** tab
2. Click the throttling dropdown
3. Select "Offline"
4. Try creating/editing a report
5. Changes should save to IndexedDB
6. Go back "Online"
7. Changes should sync to Supabase

---

**You''re all set for offline-first development with Supabase!**
