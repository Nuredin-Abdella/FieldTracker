import axios from "axios"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api/v1"

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("accessToken")
      localStorage.removeItem("refreshToken")
      localStorage.removeItem("user")
      window.location.href = "/login"
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getProfile: () => api.get("/auth/profile"),
}

export const reportAPI = {
  createReport: (data) => api.post("/reports", data),
  getReports: (params) => api.get("/reports", { params }),
  getReport: (id) => api.get(`/reports/${id}`),
  updateReport: (id, data) => api.put(`/reports/${id}`, data),
  updateReportStatus: (id, data) => api.put(`/reports/${id}/status`, data),
  deleteReport: (id) => api.delete(`/reports/${id}`),
  restoreReport: (id) => api.post(`/reports/${id}/restore`),
  getReportActivity: (id) => api.get(`/reports/${id}/activity`),
}

export const syncAPI = {
  sync: (data) => api.post("/sync", data),
}

export default api
