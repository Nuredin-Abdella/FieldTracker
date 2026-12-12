import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, User, AlertCircle, Loader, CheckCircle, Briefcase } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { colors, typography, spacing, borderRadius } from "../theme/designSystem";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: "field_worker"
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await authAPI.register(formData);
      
      const loginResponse = await authAPI.login({
        email: formData.email,
        password: formData.password
      });
      
      const { user, accessToken, refreshToken } = loginResponse.data.data;
      login(user, accessToken, refreshToken);
      setSuccess("Account created successfully! Redirecting...");
      
      setTimeout(() => {
        navigate("/dashboard");
      }, 1000);
    } catch (err) {
      const errorMsg = err.response?.data?.error?.message || err.message || "Registration failed";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: `linear-gradient(135deg, ${colors.sidebarBackground} 0%, ${colors.primaryGreen} 100%)`,
      fontFamily: typography.fontFamily,
      padding: spacing.xl,
    }}>
      {/* Auth Card */}
      <div style={{
        width: "100%",
        maxWidth: "520px",
        background: colors.white,
        borderRadius: "16px",
        padding: "48px 40px",
        boxShadow: "0 20px 60px rgba(14, 37, 34, 0.3)",
      }}>
        {/* Brand */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{
            width: "56px",
            height: "56px",
            background: colors.primaryGreen,
            borderRadius: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}>
            <span style={{
              fontSize: "28px",
              fontWeight: typography.bold,
              color: colors.brightLime,
            }}>
              F
            </span>
          </div>
          <h1 style={{
            fontSize: "24px",
            fontWeight: typography.bold,
            color: colors.mainDark,
            margin: "0 0 8px 0",
          }}>
            Create your account
          </h1>
          <p style={{
            fontSize: typography.bodyText,
            color: colors.mutedSecondary,
            margin: 0,
          }}>
            Join FieldTracks today
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{
            padding: spacing.lg,
            background: colors.priorityBackground,
            borderRadius: borderRadius.sm,
            marginBottom: spacing.xl,
            display: "flex",
            alignItems: "center",
            gap: spacing.md,
          }}>
            <AlertCircle size={18} color={colors.priorityText} />
            <span style={{
              fontSize: typography.bodyText,
              color: colors.priorityText,
            }}>
              {error}
            </span>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div style={{
            padding: spacing.lg,
            background: "#D1FAE5",
            borderRadius: borderRadius.sm,
            marginBottom: spacing.xl,
            display: "flex",
            alignItems: "center",
            gap: spacing.md,
          }}>
            <CheckCircle size={18} color={colors.primaryGreen} />
            <span style={{
              fontSize: typography.bodyText,
              color: colors.primaryGreen,
            }}>
              {success}
            </span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Name Fields */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: spacing.lg,
            marginBottom: spacing.xl,
          }}>
            <div>
              <label style={{
                display: "block",
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: "8px",
              }}>
                First Name
              </label>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: spacing.md,
                padding: "0 16px",
                height: "48px",
                background: colors.metadataSurface,
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
              }}>
                <User size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
                <input
                  type="text"
                  name="firstName"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  style={{
                    flex: 1,
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    fontSize: typography.bodyText,
                    fontFamily: typography.fontFamily,
                    color: colors.mainDark,
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{
                display: "block",
                fontSize: typography.sectionHeading,
                fontWeight: typography.semiBold,
                color: colors.mainDark,
                marginBottom: "8px",
              }}>
                Last Name
              </label>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: spacing.md,
                padding: "0 16px",
                height: "48px",
                background: colors.metadataSurface,
                border: `1px solid ${colors.subtleBorder}`,
                borderRadius: borderRadius.sm,
              }}>
                <User size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  style={{
                    flex: 1,
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    fontSize: typography.bodyText,
                    fontFamily: typography.fontFamily,
                    color: colors.mainDark,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Email Input */}
          <div style={{ marginBottom: spacing.xl }}>
            <label style={{
              display: "block",
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: "8px",
            }}>
              Email
            </label>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: spacing.md,
              padding: "0 16px",
              height: "48px",
              background: colors.metadataSurface,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: borderRadius.sm,
            }}>
              <Mail size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
              <input
                type="email"
                name="email"
                placeholder="your@example.com"
                value={formData.email}
                onChange={handleChange}
                required
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  fontSize: typography.bodyText,
                  fontFamily: typography.fontFamily,
                  color: colors.mainDark,
                }}
              />
            </div>
          </div>

          {/* Password Input */}
          <div style={{ marginBottom: spacing.xl }}>
            <label style={{
              display: "block",
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: "8px",
            }}>
              Password
            </label>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: spacing.md,
              padding: "0 16px",
              height: "48px",
              background: colors.metadataSurface,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: borderRadius.sm,
            }}>
              <Lock size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
              <input
                type="password"
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  fontSize: typography.bodyText,
                  fontFamily: typography.fontFamily,
                  color: colors.mainDark,
                }}
              />
            </div>
          </div>

          {/* Role Select */}
          <div style={{ marginBottom: "24px" }}>
            <label style={{
              display: "block",
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: "8px",
            }}>
              Role
            </label>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: spacing.md,
              padding: "0 16px",
              height: "48px",
              background: colors.metadataSurface,
              border: `1px solid ${colors.subtleBorder}`,
              borderRadius: borderRadius.sm,
            }}>
              <Briefcase size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  fontSize: typography.bodyText,
                  fontFamily: typography.fontFamily,
                  color: colors.mainDark,
                  cursor: "pointer",
                }}
              >
                <option value="field_worker">Field Worker</option>
                <option value="coordinator">Coordinator</option>
              </select>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              height: "48px",
              background: loading ? colors.mutedSecondary : colors.primaryGreen,
              color: colors.white,
              border: "none",
              borderRadius: borderRadius.sm,
              fontSize: typography.bodyText,
              fontWeight: typography.semiBold,
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.sm,
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => !loading && (e.currentTarget.style.background = colors.sidebarBackground)}
            onMouseLeave={(e) => !loading && (e.currentTarget.style.background = colors.primaryGreen)}
          >
            {loading ? (
              <>
                <Loader size={18} style={{ animation: "spin 1s linear infinite" }} />
                <span>Creating account...</span>
              </>
            ) : (
              "Create account"
            )}
          </button>
        </form>

        {/* Login Link */}
        <div style={{
          marginTop: "24px",
          paddingTop: "24px",
          borderTop: `1px solid ${colors.subtleBorder}`,
          textAlign: "center",
        }}>
          <span style={{
            fontSize: typography.bodyText,
            color: colors.mutedSecondary,
          }}>
            Already have an account?{" "}
            <Link
              to="/login"
              style={{
                color: colors.primaryGreen,
                fontWeight: typography.semiBold,
                textDecoration: "none",
              }}
            >
              Login here
            </Link>
          </span>
        </div>
      </div>

      {/* Add spinner animation */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
