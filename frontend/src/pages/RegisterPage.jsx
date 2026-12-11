import React, { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { Mail, Lock, User, AlertCircle, Loader, CheckCircle } from "lucide-react"
import { authAPI } from "../services/api"
import { useAuth } from "../hooks/useAuth"
import "../styles/auth.css"

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: "field_worker"
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)

    try {
      // Register the user
      await authAPI.register(formData)
      
      // After registration, auto-login
      const loginResponse = await authAPI.login({
        email: formData.email,
        password: formData.password
      })
      
      const { user, accessToken, refreshToken } = loginResponse.data.data
      login(user, accessToken, refreshToken)
      setSuccess("Account created successfully! Redirecting...")
      
      setTimeout(() => {
        navigate("/dashboard")
      }, 1000)
    } catch (err) {
      const errorMsg = err.response?.data?.error?.message || err.message || "Registration failed"
      setError(errorMsg)
      console.error("Registration error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-box" style={{ maxWidth: "450px" }}>
        <h1>FieldTracks</h1>
        <p>Create Your Account</p>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <CheckCircle size={18} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-4)" }}>
            <div className="form-group">
              <label>First Name</label>
              <div className="input-group">
                <User size={18} />
                <input
                  type="text"
                  name="firstName"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Last Name</label>
              <div className="input-group">
                <User size={18} />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>Email</label>
            <div className="input-group">
              <Mail size={18} />
              <input
                type="email"
                name="email"
                placeholder="your@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-group">
              <Lock size={18} />
              <input
                type="password"
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Role</label>
            <div className="input-group">
              <User size={18} />
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  fontSize: "var(--font-size-base)",
                  color: "var(--color-gray-800)",
                  background: "transparent",
                  cursor: "pointer"
                }}
              >
                <option value="field_worker">Field Worker</option>
                <option value="coordinator">Coordinator</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <><Loader size={18} /> Creating Account...</> : "Register"}
          </button>
        </form>

        <p className="auth-link">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  )
}
