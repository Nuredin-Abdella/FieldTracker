import React, { useEffect, useState } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "./context/AuthContext"
import { ProtectedRoute } from "./components/ProtectedRoute"

// Offline Services
import offlineDatabase from "./services/offline/OfflineDatabase"
import networkStatusMonitor from "./services/offline/NetworkStatusMonitor"
import operationQueue from "./services/offline/OperationQueue"
import persistenceLayer from "./services/offline/PersistenceLayer"

// Pages
import LoginPage from "./pages/LoginPage"
import RegisterPage from "./pages/RegisterPage"
import DashboardPage from "./pages/DashboardPage"
import CreateReportPage from "./pages/CreateReportPage"
import MyReportsPage from "./pages/MyReportsPage"
import AllReportsPage from "./pages/AllReportsPage"
import ReportDetailsPage from "./pages/ReportDetailsPage"
import EditReportPage from "./pages/EditReportPage"
import SyncCenterPage from "./pages/SyncCenterPage"
import ActivityHistoryPage from "./pages/ActivityHistoryPage"
import ProfilePage from "./pages/ProfilePage"
import AdminPage from "./pages/AdminPage"

// Admin Pages
import AdminDashboardPage from "./pages/admin/AdminDashboardPage"
import AdminUsersPage from "./pages/admin/AdminUsersPage"

function App() {
  const [offlineInitialized, setOfflineInitialized] = useState(false)
  const [offlineError, setOfflineError] = useState(null)

  useEffect(() => {
    async function initializeOffline() {
      try {
        console.log('[App] Starting offline infrastructure initialization...')
        await offlineDatabase.initialize()
        console.log('[App] OfflineDatabase initialized successfully')

        if ('serviceWorker' in navigator) {
          try {
            const registration = await navigator.serviceWorker.register('/service-worker.js')
            console.log('[App] Service Worker registered successfully:', registration.scope)
          } catch (swError) {
            console.warn('[App] Service Worker registration failed:', swError.message)
          }
        }

        networkStatusMonitor.start()
        const networkStatus = networkStatusMonitor.getStatusInfo()
        console.log('[App] Network status:', networkStatus.status)

        const pendingCount = await operationQueue.getCount()
        console.log(`[App] Loaded ${pendingCount} pending operations from IndexedDB`)

        await operationQueue.initialize()

        setOfflineInitialized(true)
        console.log('[App] Offline infrastructure initialization complete')
      } catch (error) {
        console.error('[App] Offline initialization failed:', error)
        setOfflineError(error.message)
        setOfflineInitialized(true)
      }
    }

    initializeOffline()

    return () => {
      console.log('[App] Cleaning up offline infrastructure...')
      if (networkStatusMonitor.isMonitoring) {
        networkStatusMonitor.stop()
      }
      console.log('[App] Cleanup complete')
    }
  }, [])

  if (!offlineInitialized) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <div style={{ textAlign: 'center' }}>
          <p>Initializing offline infrastructure...</p>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        {offlineError && (
          <div style={{
            backgroundColor: '#fef3cd',
            color: '#856404',
            padding: '12px',
            textAlign: 'center',
            borderBottom: '1px solid #ffeaa7'
          }}>
            ⚠️ Offline features may be limited: {offlineError}
          </div>
        )}
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/create"
            element={
              <ProtectedRoute>
                <CreateReportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/my"
            element={
              <ProtectedRoute>
                <MyReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/all"
            element={
              <ProtectedRoute requiredRole="coordinator">
                <AllReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/:id"
            element={
              <ProtectedRoute>
                <ReportDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/:id/edit"
            element={
              <ProtectedRoute>
                <EditReportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sync"
            element={
              <ProtectedRoute>
                <SyncCenterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/activity"
            element={
              <ProtectedRoute>
                <ActivityHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes - Separate Layout */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="coordinator">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/issues"
            element={
              <ProtectedRoute requiredRole="coordinator">
                <AllReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requiredRole="coordinator">
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute requiredRole="coordinator">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute requiredRole="coordinator">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
