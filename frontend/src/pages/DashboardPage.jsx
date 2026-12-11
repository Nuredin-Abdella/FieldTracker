import React, { useEffect, useState } from "react"
import { Layout } from "../components/Layout"
import { useAuth } from "../hooks/useAuth"
import { reportAPI } from "../services/api"

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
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
          open: reports.filter((r) => r.status === "open").length,
          inProgress: reports.filter((r) => r.status === "in_progress").length,
          resolved: reports.filter((r) => r.status === "resolved").length,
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
              <p style={{ color: "var(--color-gray-500)", fontSize: "var(--font-size-sm)" }}>Open</p>
              <p style={{ fontSize: "var(--font-size-3xl)", fontWeight: "700", color: "var(--color-info)" }}>
                {stats.open}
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
          </div>
        )}
      </div>
    </Layout>
  )
}
