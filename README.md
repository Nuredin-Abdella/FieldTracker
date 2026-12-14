# FieldTracks — Offline Field Issue Tracker

A full-stack offline-first web application (React + Vite + Express + PostgreSQL/Supabase + IndexedDB) for reporting and managing field infrastructure issues (`broken_water_point`, `damaged_equipment`, `service_interruption`, `safety_concern`, `maintenance_required`).

## Features
- **Authentication & Role-Based Access**: JWT authentication for `field_worker`, `coordinator`, and `admin` roles with protected routes.
- **Offline-First Report Creation & Persistence**: Reports and drafts are persisted locally in IndexedDB (Dexie.js) and remain available after browser refresh or restart.
- **Automatic Synchronization & Idempotency**: Queued operations (`queued`, `synchronizing`, `pending_retry`, `synchronized`, `failed`, `conflict`) sync automatically on startup, reconnect, tab focus, online edits, and manual **Sync Now** with exponential backoff, synchronization locking, and database-level idempotency (`processed_operations`).
- **Status Workflow**: `Draft → Submitted → Assigned → In Progress → Resolved` plus `Rejected` and `Resolved → In Progress` reopening (with mandatory reasons for rejection and reopening, preserved resolution history, and coordinator permission checks).
- **Activity History**: Tracks report creation, updates, status transitions, sync events, and sync errors.

## Synchronization Strategy
1. **Local Persistence**: Every offline report receives a client-generated UUID (`crypto.randomUUID()`) and is stored in IndexedDB (`reports`, `operations`, `metadata`, `drafts`). Failed syncs never delete local records.
2. **Operation Queue & Locking**: `FrontendSyncService.processPendingQueue()` uses an in-flight promise lock to prevent concurrent batch runs and recovers interrupted `syncing` operations back to `pending` on startup.
3. **Exponential Backoff**: Failed operations transition to `pending_retry` with `2s * 2^retryCount` delay (capped at `60s`, up to 5 attempts) before marking `failed` for manual retry in `/sync`.
4. **Server Idempotency & Conflict Detection**: `SyncService` verifies `idempotencyKey` and `operationId` against `processed_operations` (`UNIQUE`) and `reportId` before writing, preventing duplicate reports on retries. Version mismatches (`server_version_number > clientVersion`) return `conflict` for resolution (`local_wins` or `server_wins`).

## Testing Priorities
1. **Workflow & Authorization**: Valid/invalid status transitions, mandatory rejection/reopening reasons, coordinator/admin RBAC, and field-worker data isolation.
2. **Sync Idempotency & Conflicts**: Duplicate prevention on repeated retries, version conflict detection, and failure/backoff recovery without local data loss.
3. **Offline Storage & UI State**: IndexedDB persistence, queue ordering, auto-save timers, and accessible offline/sync indicators.

## Running Locally
1. **Apply Database Migrations** (`database/migrations/001`–`011`):
   ```bash
   cd database
   node deploy-to-supabase.js
   ```
2. **Start Backend API** (`http://localhost:3001`):
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. **Start Frontend App** (`http://localhost:5173`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Running Tests & Build
```bash
# Backend unit, HTTP route, and live PostgreSQL integration tests
cd backend && npm test

# Frontend unit/integration tests
cd frontend && npm test

# Frontend production build
cd frontend && npm run build
```
