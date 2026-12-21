import React, { createContext, useState, useEffect, useCallback } from "react";
import { authAPI } from "../services/api";
import { warmupOfflineData } from "../services/offline/OfflineWarmup";

export const AuthContext = createContext();

function normalizeUser(userData) {
  if (!userData) return null;
  const fullName =
    userData.fullName ||
    [userData.firstName, userData.lastName].filter(Boolean).join(" ").trim() ||
    userData.email;
  return {
    ...userData,
    fullName,
    accountStatus: userData.accountStatus || (userData.isActive === false ? "suspended" : "active"),
    mustChangePassword: Boolean(userData.mustChangePassword),
  };
}

function isTokenExpired(jwtToken) {
  if (!jwtToken || typeof jwtToken !== "string") return true;
  const parts = jwtToken.split(".");
  if (parts.length !== 3) return false; // Allow non-JWT test tokens if any
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (typeof payload.exp === "number") {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setRefreshToken(null);
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const storedToken = localStorage.getItem("accessToken");
        const storedRefreshToken = localStorage.getItem("refreshToken");
        const storedUser = localStorage.getItem("user");
        const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;

        if (storedToken && storedUser && (isOffline || !isTokenExpired(storedToken))) {
          const parsedUser = normalizeUser(JSON.parse(storedUser));
          setToken(storedToken);
          setRefreshToken(storedRefreshToken);
          setUser(parsedUser);

          if (!isOffline) {
            try {
              const res = await authAPI.getMe();
              if (!cancelled && res?.data?.data) {
                const verifiedUser = normalizeUser(res.data.data);
                setUser(verifiedUser);
                localStorage.setItem("user", JSON.stringify(verifiedUser));
                warmupOfflineData(verifiedUser);
              }
            } catch (verifyErr) {
              const status = verifyErr?.response?.status;
              if (!cancelled && (status === 401 || status === 403)) {
                logout();
              }
            }
          }
        } else if (storedToken || storedUser) {
          logout();
        }
      } catch {
        logout();
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, [logout]);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, [logout]);

  const login = useCallback((userData, accessToken, refreshTokenValue) => {
    const normalized = normalizeUser(userData);
    setUser(normalized);
    setToken(accessToken);
    setRefreshToken(refreshTokenValue || null);
    localStorage.setItem("accessToken", accessToken);
    if (refreshTokenValue) {
      localStorage.setItem("refreshToken", refreshTokenValue);
    } else {
      localStorage.removeItem("refreshToken");
    }
    localStorage.setItem("user", JSON.stringify(normalized));
    warmupOfflineData(normalized);
  }, []);

  const updateUser = useCallback((userData) => {
    const normalized = normalizeUser(userData);
    setUser(normalized);
    localStorage.setItem("user", JSON.stringify(normalized));
    warmupOfflineData(normalized);
  }, []);

  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  const isAuthenticated = !!token && !!user && (isOffline || !isTokenExpired(token));

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        refreshToken,
        loading,
        login,
        updateUser,
        logout,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
