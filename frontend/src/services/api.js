import axios from "axios";
import apiCache, { buildApiCacheKey } from "./offline/ApiCache";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api/v1";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

function isBrowserOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

function buildOfflineCachedResponse(config, data) {
  return {
    data,
    status: 200,
    statusText: "OK (Offline Cache)",
    headers: { "x-offline-cache": "true" },
    config,
    fromOfflineCache: true,
  };
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const method = (config.method || "get").toLowerCase();
  if (method === "get" && isBrowserOffline() && !config.skipOfflineCache) {
    const cacheKey = buildApiCacheKey(config);
    config.adapter = async () => {
      const cached = await apiCache.get(cacheKey);
      if (cached && cached.data !== undefined) {
        return buildOfflineCachedResponse(config, cached.data);
      }
      const err = new Error("Offline and no cached data available");
      err.config = config;
      err.isOffline = true;
      err.isAxiosError = true;
      throw err;
    };
  }

  return config;
});

api.interceptors.response.use(
  (response) => {
    const method = (response?.config?.method || "get").toLowerCase();
    if (
      method === "get" &&
      !response.fromOfflineCache &&
      !response.config?.skipOfflineCache &&
      response?.data !== undefined
    ) {
      const cacheKey = buildApiCacheKey(response.config);
      apiCache.set(cacheKey, response.data).catch(() => {});
    }
    return response;
  },
  async (error) => {
    const requestUrl = error.config?.url || "";
    const isAuthAttempt =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/change-password");

    if (error.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      apiCache.clearAll().catch(() => {});
      window.dispatchEvent(new Event("auth:unauthorized"));
      return Promise.reject(error);
    }

    const method = (error.config?.method || "get").toLowerCase();
    const isNetworkFailure =
      !error.response || error.response?.status === 503 || error.isOffline || isBrowserOffline();

    if (method === "get" && isNetworkFailure && error.config && !error.config.skipOfflineCache) {
      const cacheKey = buildApiCacheKey(error.config);
      const cached = await apiCache.get(cacheKey);
      if (cached && cached.data !== undefined) {
        return buildOfflineCachedResponse(error.config, cached.data);
      }
    }

    if (isNetworkFailure) {
      error.isOffline = true;
      if (!error.response && !requestUrl.includes("/auth/login")) {
        error.message = "You are offline. Please reconnect to complete this action.";
      }
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => api.get("/auth/me"),
  getProfile: () => api.get("/auth/profile"),
  changePassword: (data) => api.post("/auth/change-password", data),
  logout: () => api.post("/auth/logout"),
  getUsers: () => api.get("/auth/users"),
};

export const adminAPI = {
  getDashboardStats: () => api.get("/admin/dashboard/stats"),
  getRecentUsers: (params) => api.get("/admin/dashboard/recent-users", { params }),
  getRecentActivity: (params) => api.get("/admin/dashboard/recent-activity", { params }),
  getUsers: (params) => api.get("/admin/users", { params }),
  getUserDetails: (id) => api.get(`/admin/users/${id}`),
  createUser: (data) => api.post("/admin/users", data),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data),
  updateUserStatus: (id, data) => api.patch(`/admin/users/${id}/status`, data),
  deleteUser: (id, data) => api.delete(`/admin/users/${id}`, { data }),
  resetUserPassword: (id, data) => api.post(`/admin/users/${id}/reset-password`, data),
  getRegistrations: (params) => api.get("/admin/registrations", { params }),
  approveRegistration: (id) => api.patch(`/admin/registrations/${id}/approve`),
  rejectRegistration: (id, data) => api.patch(`/admin/registrations/${id}/reject`, data),
  getReports: (params) => api.get("/admin/reports", { params }),
  getActivity: (params) => api.get("/admin/activity", { params }),
  getSyncMonitoring: (params) => api.get("/admin/sync", { params }),
  getSettings: () => api.get("/admin/settings"),
  updateSettings: (data) => api.patch("/admin/settings", data),
};

export const reportAPI = {
  createReport: (data) => api.post("/reports", data),
  getReports: (params) => api.get("/reports", { params }),
  getReport: (id) => api.get(`/reports/${id}`),
  updateReport: (id, data) => api.put(`/reports/${id}`, data),
  updateReportStatus: (id, data) => api.put(`/reports/${id}/status`, data),
  deleteReport: (id, reason) => api.delete(`/reports/${id}`, { data: { reason } }),
  restoreReport: (id) => api.post(`/reports/${id}/restore`),
  getReportActivity: (id, params) => api.get(`/reports/${id}/activity`, { params }),
  getAllActivity: (params) => api.get("/reports/activity/all", { params }),
};

export const syncAPI = {
  sync: (data) => api.post("/sync", data),
  getStatus: () => api.get("/sync/status"),
};

export default api;
