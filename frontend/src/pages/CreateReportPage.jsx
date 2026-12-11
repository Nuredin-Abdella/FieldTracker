import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Layout } from "../components/Layout"
import { useOfflineContext } from "../context/OfflineContext"
import DraftAutoSaveIndicator from "../components/offline/DraftAutoSaveIndicator"
import { useAuth } from "../hooks/useAuth"
import { v4 as uuidv4 } from "uuid"

export default function CreateReportPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { isOnline, createReport } = useOfflineContext()
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "draft",
    location: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [lastSaveTime, setLastSaveTime] = useState(null)
  const [useCurrentLocation, setUseCurrentLocation] = useState(false)
  const [locationLoading, setLocationLoading] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser")
      return
    }

    setLocationLoading(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        }
        setFormData(prev => ({ 
          ...prev, 
          location: JSON.stringify(location)
        }))
        setUseCurrentLocation(true)
        setLocationLoading(false)
      },
      (error) => {
        console.error("Error getting location:", error)
        alert("Failed to get your location. Please enter it manually or check your browser permissions.")
        setLocationLoading(false)
      }
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.title.trim()) {
      setError("Please enter a title")
      return
    }

    setLoading(true)
    setError("")

    try {
      // Parse location if it's a string
      let locationObj = null
      if (formData.location) {
        try {
          locationObj = typeof formData.location === 'string' 
            ? JSON.parse(formData.location) 
            : formData.location
        } catch (e) {
          console.error("Invalid location format:", e)
        }
      }

      // Create report using OfflineContext
      const report = await createReport({
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        status: formData.status,
        location: locationObj,
        creator: {
          id: user.id,
          email: user.email,
          fullName: user.fullName
        }
      })

      setLastSaveTime(Date.now())

      // Show success message
      const message = isOnline 
        ? "Report created successfully and queued for sync!" 
        : "Report saved offline. It will sync when you're back online."
      
      alert(message)
      navigate("/reports/my")
    } catch (err) {
      console.error("Failed to create report:", err)
      setError(err.message || "Failed to create report")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div style={{ maxWidth: "800px", margin: "0 auto", padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <h1 style={{ fontSize: "28px", fontWeight: "700", margin: 0 }}>Create Report</h1>
          <DraftAutoSaveIndicator 
            lastSaveTime={lastSaveTime} 
            isSaving={loading}
          />
        </div>

        {!isOnline && (
          <div style={{ padding: "16px", background: "#fef3c7", border: "1px solid #fbbf24", borderRadius: "8px", marginBottom: "24px" }}>
            <p style={{ fontSize: "14px", color: "#92400e", margin: 0 }}>
              You're offline. This report will be saved locally and synced when you're back online.
            </p>
          </div>
        )}

        {error && (
          <div style={{ padding: "16px", background: "#fee2e2", border: "1px solid #ef4444", borderRadius: "8px", marginBottom: "24px" }}>
            <p style={{ fontSize: "14px", color: "#991b1b", margin: 0 }}>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ background: "white", padding: "24px", borderRadius: "8px", border: "1px solid #e5e7eb" }}>
          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: "500", color: "#374151" }}>
              Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              placeholder="Enter report title"
              style={{ width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "14px" }}
            />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: "500", color: "#374151" }}>
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={6}
              placeholder="Describe the issue or observation..."
              style={{ width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "14px", resize: "vertical" }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
            <div>
              <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: "500", color: "#374151" }}>
                Priority
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                style={{ width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "14px" }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: "500", color: "#374151" }}>
                Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                style={{ width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "14px" }}
              >
                <option value="draft">Draft</option>
                <option value="submitted">Submitted</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: "24px" }}>
            <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: "500", color: "#374151" }}>
              Location
            </label>
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <button
                type="button"
                onClick={getCurrentLocation}
                disabled={locationLoading}
                style={{ 
                  padding: "10px 16px", 
                  background: locationLoading ? "#9ca3af" : "#667eea", 
                  color: "white", 
                  border: "none", 
                  borderRadius: "6px", 
                  fontSize: "14px", 
                  fontWeight: "500",
                  cursor: locationLoading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                {locationLoading ? "Getting Location..." : "Use Current Location"}
              </button>
              {useCurrentLocation && formData.location && (
                <span style={{ fontSize: "12px", color: "#059669", fontWeight: "500" }}>
                  ? Location captured
                </span>
              )}
            </div>
            {useCurrentLocation && formData.location && (
              <div style={{ marginTop: "8px", padding: "8px", background: "#f3f4f6", borderRadius: "4px", fontSize: "12px", color: "#6b7280" }}>
                {(() => {
                  try {
                    const loc = JSON.parse(formData.location)
                    return `Latitude: ${loc.latitude.toFixed(6)}, Longitude: ${loc.longitude.toFixed(6)}`
                  } catch {
                    return formData.location
                  }
                })()}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", paddingTop: "16px", borderTop: "1px solid #e5e7eb" }}>
            <button
              type="button"
              onClick={() => navigate("/reports/my")}
              style={{ padding: "10px 20px", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "14px", fontWeight: "500", color: "#374151", background: "white", cursor: "pointer" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{ 
                padding: "10px 20px", 
                background: loading ? "#9ca3af" : "#667eea", 
                color: "white", 
                border: "none", 
                borderRadius: "6px", 
                fontSize: "14px", 
                fontWeight: "500",
                cursor: loading ? "not-allowed" : "pointer"
              }}
            >
              {loading ? "Creating..." : "Create Report"}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  )
}


