import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, AlertCircle, Loader } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { colors, typography, spacing, borderRadius, components } from "../theme/designSystem";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await authAPI.login({ email, password });
      const { user, accessToken, refreshToken } = response.data.data;
      login(user, accessToken, refreshToken);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.error?.message || "Login failed");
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
        maxWidth: "420px",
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
            Welcome back
          </h1>
          <p style={{
            fontSize: typography.bodyText,
            color: colors.mutedSecondary,
            margin: 0,
          }}>
            Sign in to FieldTracks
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

        {/* Form */}
        <form onSubmit={handleSubmit}>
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
                placeholder="your@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
          <div style={{ marginBottom: "24px" }}>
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
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
                <span>Signing in...</span>
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </form>

        {/* Register Link */}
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
            Don\'t have an account?{" "}
            <Link
              to="/register"
              style={{
                color: colors.primaryGreen,
                fontWeight: typography.semiBold,
                textDecoration: "none",
              }}
            >
              Register here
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
