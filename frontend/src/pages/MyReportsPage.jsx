import React, { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { Layout } from "../components/Layout"
import { useOfflineContext } from "../context/OfflineContext"
import { Clock, AlertCircle, CheckCircle } from "lucide-react"
import { getStatusColor, formatStatusForDisplay } from "../utils/statusHelpers"

export default function MyReportsPage() {
  const { isOnline, persistenceLayer } = useOfflineContext()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    loadReports()
  }, [])

  const loadReports = async () => {
    try {
      setLoading(true)
      const user = JSON.parse(localStorage.getItem("user"))
      
      if (!persistenceLayer || !persistenceLayer.reports) {
        setError("Offline storage not initialized yet")
        return
      }
      
      // Get reports from IndexedDB
      const localReports = await persistenceLayer.reports.getReportsByUserId(user.id)
      
      setReports(localReports || [])
    } catch (err) {
      console.error("Failed to load reports:", err)
      setError(err.message || "Failed to load reports")
    } finally {
      setLoading(false)
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "high": return "#ef4444"
      case "medium": return "#f59e0b"
      case "low": return "#10b981"
      default: return "#6b7280"
    }
  }

  const getSyncStatusBadge = (syncStatus) => {
    switch (syncStatus) {
      case "pending_initial_sync":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "4px 8px", background: "#fef3c7", color: "#92400e", borderRadius: "6px", fontSize: "12px" }}>
            <Clock size={12} />
            Pending Sync
          </span>
        )
      case "pending_sync":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "4px 8px", background: "#fef3c7", color: "#92400e", borderRadius: "6px", fontSize: "12px" }}>
            <Clock size={12} />
            Changes Pending
          </span>
        )
      case "synced":
      case "in_sync":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "4px 8px", background: "#d1fae5", color: "#065f46", borderRadius: "6px", fontSize: "12px" }}>
            <CheckCircle size={12} />
            Synced
          </span>
        )
      case "conflicted":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "4px 8px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "12px" }}>
            <AlertCircle size={12} />
            Conflict
          </span>
        )
      default:
        return null
    }
  }

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A"
    const date = new Date(timestamp)
    return date.toLocaleDateString() + " " + date.toLocaleTimeString()
  }

  if (loading) {
    return (
      <Layout>
        <div style={{ padding: "var(--spacing-6)", textAlign: "center" }}>
          <p>Loading reports...</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div style={{ padding: "var(--spacing-6)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--spacing-6)" }}>
          <h1 style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700" }}>My Reports</h1>
          <Link 
            to="/reports/create"
            style={{ padding: "var(--spacing-3) var(--spacing-6)", background: "var(--color-primary)", color: "white", borderRadius: "8px", textDecoration: "none", fontWeight: "500" }}
          >
            Create Report
          </Link>
        </div>

        {!isOnline && (
          <div style={{ padding: "var(--spacing-4)", background: "#fef3c7", border: "1px solid #fbbf24", borderRadius: "8px", marginBottom: "var(--spacing-4)" }}>
            <p style={{ fontSize: "var(--font-size-sm)", color: "#92400e" }}>
              You're offline. Showing locally stored reports. Some data may not be up to date.
            </p>
          </div>
        )}

        {error && (
          <div style={{ padding: "var(--spacing-4)", background: "#fee2e2", border: "1px solid #ef4444", borderRadius: "8px", marginBottom: "var(--spacing-4)", color: "#991b1b" }}>
            {error}
          </div>
        )}

        {reports.length === 0 ? (
          <div style={{ padding: "var(--spacing-8)", textAlign: "center", background: "white", borderRadius: "8px", border: "1px solid var(--color-gray-200)" }}>
            <p style={{ color: "var(--color-gray-600)", marginBottom: "var(--spacing-4)" }}>No reports found</p>
            <Link 
              to="/reports/create"
              style={{ padding: "var(--spacing-3) var(--spacing-6)", background: "var(--color-primary)", color: "white", borderRadius: "8px", textDecoration: "none", fontWeight: "500" }}
            >
              Create Your First Report
            </Link>
          </div>
        ) : (
          <div style={{ background: "white", borderRadius: "8px", border: "1px solid var(--color-gray-200)", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: "var(--color-gray-50)", borderBottom: "1px solid var(--color-gray-200)" }}>
                <tr>
                  <th style={{ padding: "var(--spacing-3)", textAlign: "left", fontWeight: "600", fontSize: "var(--font-size-sm)" }}>Title</th>
                  <th style={{ padding: "var(--spacing-3)", textAlign: "left", fontWeight: "600", fontSize: "var(--font-size-sm)" }}>Priority</th>
                  <th style={{ padding: "var(--spacing-3)", textAlign: "left", fontWeight: "600", fontSize: "var(--font-size-sm)" }}>Status</th>
                  <th style={{ padding: "var(--spacing-3)", textAlign: "left", fontWeight: "600", fontSize: "var(--font-size-sm)" }}>Sync Status</th>
                  <th style={{ padding: "var(--spacing-3)", textAlign: "left", fontWeight: "600", fontSize: "var(--font-size-sm)" }}>Created</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id} style={{ borderBottom: "1px solid var(--color-gray-100)" }}>
                    <td style={{ padding: "var(--spacing-3)" }}>
                      <Link 
                        to={/reports/}
                        style={{ color: "var(--color-primary)", textDecoration: "none", fontWeight: "500" }}
                      >
                        {report.title}
                      </Link>
                    </td>
                    <td style={{ padding: "var(--spacing-3)" }}>
                      <span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: getPriorityColor(report.priority), marginRight: "8px" }}></span>
                      {report.priority}
                    </td>
                    <td style={{ padding: "var(--spacing-3)" }}>
                      <span style={{ padding: "4px 8px", borderRadius: "12px", fontSize: "12px", fontWeight: "500", background: ${getStatusColor(report.status)}20, color: getStatusColor(report.status) }}>
                        {formatStatusForDisplay(report.status)}
                      </span>
                    </td>
                    <td style={{ padding: "var(--spacing-3)" }}>
                      {getSyncStatusBadge(report.syncStatus)}
                    </td>
                    <td style={{ padding: "var(--spacing-3)", fontSize: "var(--font-size-sm)", color: "var(--color-gray-600)" }}>
                      {formatDate(report.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  )
}
