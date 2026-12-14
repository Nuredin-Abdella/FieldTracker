import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getDashboardPathForRole } from "../utils/roleHelpers";

export const ProtectedRoute = ({ children, requiredRole, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              animation: "spin 1s linear infinite",
              width: "48px",
              height: "48px",
              borderBottom: "2px solid #1F765F",
              borderRadius: "50%",
              margin: "0 auto",
            }}
          ></div>
          <p style={{ marginTop: "16px", color: "#6E817B" }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.accountStatus && user.accountStatus !== "active") {
    return <Navigate to="/login" replace />;
  }

  if (user?.mustChangePassword && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }

  const permittedRoles = allowedRoles || (requiredRole ? [requiredRole] : null);
  if (permittedRoles && !permittedRoles.includes(user?.role)) {
    return <Navigate to={getDashboardPathForRole(user?.role)} replace />;
  }

  return children;
};
