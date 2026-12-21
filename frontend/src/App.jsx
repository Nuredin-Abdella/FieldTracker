import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { useAuth } from "./hooks/useAuth";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { getDashboardPathForRole } from "./utils/roleHelpers";

// Offline Services
import offlineDatabase from "./services/offline/OfflineDatabase";
import networkStatusMonitor from "./services/offline/NetworkStatusMonitor";
import operationQueue from "./services/offline/OperationQueue";

// Auth & Shared Pages
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import DashboardPage from "./pages/DashboardPage";
import CreateReportPage from "./pages/CreateReportPage";
import MyReportsPage from "./pages/MyReportsPage";
import AllReportsPage from "./pages/AllReportsPage";
import ReportDetailsPage from "./pages/ReportDetailsPage";
import EditReportPage from "./pages/EditReportPage";
import SyncCenterPage from "./pages/SyncCenterPage";
import ActivityHistoryPage from "./pages/ActivityHistoryPage";
import ProfilePage from "./pages/ProfilePage";

// Admin Pages
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminCreateUserPage from "./pages/admin/AdminCreateUserPage";
import AdminUserDetailsPage from "./pages/admin/AdminUserDetailsPage";
import AdminRegistrationsPage from "./pages/admin/AdminRegistrationsPage";
import AdminReportsPage from "./pages/admin/AdminReportsPage";
import AdminActivityPage from "./pages/admin/AdminActivityPage";
import AdminSyncPage from "./pages/admin/AdminSyncPage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage";

function RoleHomeRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (user?.mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }
  return <Navigate to={getDashboardPathForRole(user?.role)} replace />;
}

function RootLandingOrDashboard() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) {
    return <LandingPage />;
  }
  if (user?.mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }
  return <Navigate to={getDashboardPathForRole(user?.role)} replace />;
}

function App() {
  const [offlineInitialized, setOfflineInitialized] = useState(false);
  const [offlineError, setOfflineError] = useState(null);

  useEffect(() => {
    async function initializeOffline() {
      try {
        console.log("[App] Starting offline infrastructure initialization...");
        console.log("[App] Step 1: Initializing OfflineDatabase...");
        await offlineDatabase.initialize();
        console.log("[App] OfflineDatabase initialized successfully");

        console.log("[App] Step 2: Registering Service Worker...");
        if ("serviceWorker" in navigator) {
          try {
            const registration = await navigator.serviceWorker.register("/service-worker.js");
            console.log("[App] Service Worker registered successfully:", registration.scope);
          } catch (swError) {
            console.warn(`[App] Service Worker registration failed: ${swError.message}`);
          }
        }

        console.log("[App] Step 3: Starting NetworkStatusMonitor...");
        networkStatusMonitor.start();
        const networkStatus = networkStatusMonitor.getStatusInfo();
        console.log("[App] Network status:", networkStatus.status);

        console.log("[App] Step 4: Loading persisted data...");
        const pendingCount = await operationQueue.getCount();
        console.log(`[App] Loaded ${pendingCount} pending operations from IndexedDB`);
        if (pendingCount > 0) {
          console.log(`[App] ${pendingCount} pending operations awaiting synchronization`);
        }

        console.log("[App] Step 5: UI components ready");
        await operationQueue.initialize();
        console.log("[App] Step 6: OperationQueue initialized");

        setOfflineInitialized(true);
        console.log("[App] Offline infrastructure initialization complete");
      } catch (error) {
        console.error("[App] Offline initialization failed:", error);
        setOfflineError(error.message);
        setOfflineInitialized(true);
      }
    }

    initializeOffline();

    return () => {
      console.log("[App] Cleaning up offline infrastructure...");
      if (networkStatusMonitor.isMonitoring) {
        networkStatusMonitor.stop();
      }
      console.log("[App] Cleanup complete");
    };
  }, []);

  if (!offlineInitialized) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <p>Initializing offline infrastructure...</p>
        </div>
      </div>
    );
  }

  return (
    <LanguageProvider>
      <BrowserRouter>
        <AuthProvider>
        {offlineError && (
          <div
            style={{
              backgroundColor: "#fef3cd",
              color: "#856404",
              padding: "12px",
              textAlign: "center",
              borderBottom: "1px solid #ffeaa7",
              fontSize: "14px",
            }}
          >
            ⚠️ Offline features may be limited: {offlineError}
          </div>
        )}
        <Routes>
          <Route path="/landing" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/change-password"
            element={
              <ProtectedRoute>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <RoleHomeRedirect />
              </ProtectedRoute>
            }
          />

          {/* Role-specific Dashboards */}
          <Route
            path="/worker/dashboard"
            element={
              <ProtectedRoute allowedRoles={["field_worker"]}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/dashboard"
            element={
              <ProtectedRoute allowedRoles={["coordinator"]}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Field Worker & Coordinator Workflows */}
          <Route
            path="/reports"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator"]}>
                <MyReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/create"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator"]}>
                <CreateReportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/my"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator"]}>
                <MyReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/all"
            element={
              <ProtectedRoute allowedRoles={["coordinator"]}>
                <AllReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/:id"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator", "admin"]}>
                <ReportDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/:id/edit"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator", "admin"]}>
                <EditReportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sync"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator"]}>
                <SyncCenterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/activity"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator"]}>
                <ActivityHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={["field_worker", "coordinator"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Separate Administrator Dashboard Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <Navigate to="/admin/dashboard" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users/create"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminCreateUserPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users/:id"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminUserDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/registrations"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminRegistrationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/activity"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminActivityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sync"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminSyncPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<RootLandingOrDashboard />} />
          <Route path="*" element={<RoleHomeRedirect />} />
        </Routes>
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  );
}

export default App;
