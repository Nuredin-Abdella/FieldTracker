import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Mail, Lock, User, Phone, AlertCircle, Loader, CheckCircle, Info, ArrowLeft } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTranslation } from "../hooks/useTranslation";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { getDashboardPathForRole } from "../utils/roleHelpers";
import { colors, typography, spacing, borderRadius } from "../theme/designSystem";

export default function RegisterPage() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated) {
    if (user?.mustChangePassword) {
      return <Navigate to="/change-password" replace />;
    }
    return <Navigate to={getDashboardPathForRole(user?.role)} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmittedEmail("");

    const trimmedName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();

    if (trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (
      formData.password.length < 8 ||
      !/[A-Za-z]/.test(formData.password) ||
      !/\d/.test(formData.password)
    ) {
      setError(
        "Password must be at least 8 characters and include at least one letter and one number."
      );
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await authAPI.register({
        fullName: trimmedName,
        email: trimmedEmail,
        phoneNumber: formData.phoneNumber.trim() || undefined,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      setSubmittedEmail(trimmedEmail);
      setFormData({
        fullName: "",
        email: "",
        phoneNumber: "",
        password: "",
        confirmPassword: "",
      });
    } catch (err) {
      const errorMsg =
        err.response?.data?.error?.details?.[0]?.message ||
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        "Registration failed";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const inputWrapperStyle = {
    display: "flex",
    alignItems: "center",
    gap: spacing.md,
    padding: "0 16px",
    height: "48px",
    background: colors.metadataSurface,
    border: `1px solid ${colors.subtleBorder}`,
    borderRadius: borderRadius.sm,
  };

  const inputStyle = {
    flex: 1,
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: typography.bodyText,
    fontFamily: typography.fontFamily,
    color: colors.mainDark,
  };

  return (
    <div
      className="auth-card-shell"
      style={{
        background: `linear-gradient(135deg, ${colors.sidebarBackground} 0%, ${colors.primaryGreen} 100%)`,
        fontFamily: typography.fontFamily,
      }}
    >
      <div
        className="auth-card"
        style={{
          maxWidth: "500px",
        }}
      >
        <div style={{ marginBottom: "18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: typography.metadata,
              fontWeight: typography.semiBold,
              color: colors.primaryGreen,
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={15} />
            <span>{t("common.backToSite")}</span>
          </Link>
          <LanguageSwitcher variant="compact" />
        </div>

        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              background: colors.primaryGreen,
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
            }}
          >
            <span
              style={{
                fontSize: "28px",
                fontWeight: typography.bold,
                color: colors.brightLime,
              }}
            >
              F
            </span>
          </div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: typography.bold,
              color: colors.mainDark,
              margin: "0 0 8px 0",
            }}
          >
            {t("auth.registerTitle")}
          </h1>
          <p
            style={{
              fontSize: typography.bodyText,
              color: colors.mutedSecondary,
              margin: 0,
            }}
          >
            {t("auth.registerSubtitle")}
          </p>
        </div>

        <div
          style={{
            padding: "12px 14px",
            background: "#EFF6FF",
            border: "1px solid #BFDBFE",
            borderRadius: borderRadius.sm,
            marginBottom: spacing.xl,
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
          }}
        >
          <Info size={18} color="#1D4ED8" style={{ flexShrink: 0, marginTop: "2px" }} />
          <span style={{ fontSize: typography.metadata, color: "#1E40AF", lineHeight: 1.5 }}>
            Public registration creates a <strong>Field Worker</strong> account with{" "}
            <strong>Pending</strong> status. An Administrator must approve your registration
            before you can sign in.
          </span>
        </div>

        {error && (
          <div
            style={{
              padding: spacing.lg,
              background: colors.priorityBackground,
              borderRadius: borderRadius.sm,
              marginBottom: spacing.xl,
              display: "flex",
              alignItems: "center",
              gap: spacing.md,
            }}
          >
            <AlertCircle size={18} color={colors.priorityText} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: typography.bodyText, color: colors.priorityText }}>
              {error}
            </span>
          </div>
        )}

        {submittedEmail ? (
          <div
            style={{
              padding: "24px",
              background: "#ECFDF5",
              border: "1px solid #A7F3D0",
              borderRadius: borderRadius.md,
              textAlign: "center",
            }}
          >
            <CheckCircle
              size={40}
              color={colors.primaryGreen}
              style={{ margin: "0 auto 12px", display: "block" }}
            />
            <h2
              style={{
                fontSize: "18px",
                fontWeight: typography.bold,
                color: colors.mainDark,
                marginBottom: "8px",
              }}
            >
              {t("auth.pendingApprovalTitle")}
            </h2>
            <p
              style={{
                fontSize: typography.bodyText,
                color: colors.mainDark,
                lineHeight: 1.6,
                marginBottom: "18px",
              }}
            >
              {t("auth.pendingApprovalDesc")}
            </p>
            <Link
              to="/login"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                height: "44px",
                padding: "0 24px",
                background: colors.primaryGreen,
                color: colors.white,
                borderRadius: borderRadius.sm,
                textDecoration: "none",
                fontSize: typography.bodyText,
                fontWeight: typography.semiBold,
              }}
            >
              {t("auth.goToSignIn")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: spacing.lg }}>
              <label
                htmlFor="reg-fullName"
                style={{
                  display: "block",
                  fontSize: typography.sectionHeading,
                  fontWeight: typography.semiBold,
                  color: colors.mainDark,
                  marginBottom: "8px",
                }}
              >
                {t("auth.fullName")}
              </label>
              <div style={inputWrapperStyle}>
                <User size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
                <input
                  id="reg-fullName"
                  type="text"
                  name="fullName"
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: spacing.lg }}>
              <label
                htmlFor="reg-email"
                style={{
                  display: "block",
                  fontSize: typography.sectionHeading,
                  fontWeight: typography.semiBold,
                  color: colors.mainDark,
                  marginBottom: "8px",
                }}
              >
                {t("auth.emailAddress")}
              </label>
              <div style={inputWrapperStyle}>
                <Mail size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
                <input
                  id="reg-email"
                  type="email"
                  name="email"
                  placeholder="worker@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: spacing.lg }}>
              <label
                htmlFor="reg-phoneNumber"
                style={{
                  display: "block",
                  fontSize: typography.sectionHeading,
                  fontWeight: typography.semiBold,
                  color: colors.mainDark,
                  marginBottom: "8px",
                }}
              >
                {t("auth.phoneOptional")}
              </label>
              <div style={inputWrapperStyle}>
                <Phone size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
                <input
                  id="reg-phoneNumber"
                  type="tel"
                  name="phoneNumber"
                  placeholder="+1 555 0199"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: spacing.lg }}>
              <label
                htmlFor="reg-password"
                style={{
                  display: "block",
                  fontSize: typography.sectionHeading,
                  fontWeight: typography.semiBold,
                  color: colors.mainDark,
                  marginBottom: "8px",
                }}
              >
                {t("auth.passwordRequired")}
              </label>
              <div style={inputWrapperStyle}>
                <Lock size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
                <input
                  id="reg-password"
                  type="password"
                  name="password"
                  placeholder="Min. 8 characters (letters & numbers)"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: "24px" }}>
              <label
                htmlFor="reg-confirmPassword"
                style={{
                  display: "block",
                  fontSize: typography.sectionHeading,
                  fontWeight: typography.semiBold,
                  color: colors.mainDark,
                  marginBottom: "8px",
                }}
              >
                {t("auth.confirmPassword")}
              </label>
              <div style={inputWrapperStyle}>
                <Lock size={18} strokeWidth={1.5} color={colors.mutedSecondary} />
                <input
                  id="reg-confirmPassword"
                  type="password"
                  name="confirmPassword"
                  placeholder="Re-enter your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  style={inputStyle}
                />
              </div>
            </div>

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
            >
              {loading ? (
                <>
                  <Loader size={18} style={{ animation: "spin 1s linear infinite" }} />
                  <span>{t("auth.submittingRegistration")}</span>
                </>
              ) : (
                t("auth.submitRegistration")
              )}
            </button>
          </form>
        )}

        <div
          style={{
            marginTop: "24px",
            paddingTop: "20px",
            borderTop: `1px solid ${colors.subtleBorder}`,
            textAlign: "center",
          }}
        >
          <span style={{ fontSize: typography.bodyText, color: colors.mutedSecondary }}>
            {t("auth.alreadyHaveAccount")}{" "}
            <Link
              to="/login"
              style={{
                color: colors.primaryGreen,
                fontWeight: typography.semiBold,
                textDecoration: "none",
              }}
            >
              {t("auth.signInHere")}
            </Link>
          </span>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
