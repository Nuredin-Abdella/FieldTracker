import React, { useEffect, useState } from "react"
import { Layout } from "../components/Layout"
import { useAuth } from "../hooks/useAuth"
import { reportAPI } from "../services/api"

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    submitted: 0,
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await reportAPI.getReports({ limit: 1000 })
        const reports = response.data.data.reports || []
        
        setStats({
          total: reports.length,
          draft: reports.filter((r) => r.status === "draft").length,
          submitted: reports.filter((r) => r.status === "submitted").length,
          assigned: reports.filter((r) => r.status === "assigned").length,
          inProgress: reports.filter((r) => r.status === "in_progress").length,
          resolved: reports.filter((r) => r.status === "resolved").length,
          rejected: reports.filter((r) => r.status === "rejected").length,
        })
      } catch (err) {
        setError("Failed to load dashboard data")
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  return (
    <Layout>
      <div>
        <h1 style={{ fontSize: "var(--font-size-3xl)", marginBottom: "var(--spacing-8)", fontWeight: "600" }}>
          Dashboard
        </h1>

        {error && <p style={{ color: "var(--color-danger)" }}>{error}</p>}

        {loading ? (
          <p>Loading...</p>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "var(--spacing-6)",
            }}
          >
            <div
              style={{
                background: "white",
                padding: "var(--spacing-6)",
                borderRadius: "var(--radius-lg)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>Total Reports</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "var(--color-primary)" }}>
                {stats.total}
              </p>
            </div>

            <div style={{ background: "white", padding: "var(--spacing-6)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>Draft</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "#9ca3af" }}>
                {stats.draft}
              </p>
            </div>

            <div style={{ background: "white", padding: "var(--spacing-6)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>Submitted</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "#3b82f6" }}>
                {stats.submitted}
              </p>
            </div>

            <div style={{ background: "white", padding: "var(--spacing-6)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>Assigned</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "#8b5cf6" }}>
                {stats.assigned}
              </p>
            </div>

            <div style={{ background: "white", padding: "var(--spacing-6)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>In Progress</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "var(--color-warning)" }}>
                {stats.inProgress}
              </p>
            </div>

            <div style={{ background: "white", padding: "var(--spacing-6)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>Resolved</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "var(--color-success)" }}>
                {stats.resolved}
              </p>
            </div>

            <div style={{ background: "white", padding: "var(--spacing-6)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>Rejected</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "#ef4444" }}>
                {stats.rejected}
              </p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
