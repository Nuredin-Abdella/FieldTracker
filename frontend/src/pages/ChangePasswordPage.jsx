import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, AlertCircle, CheckCircle, ShieldCheck, LogOut } from "lucide-react";
import { authAPI } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { getDashboardPathForRole } from "../utils/roleHelpers";
import { colors, typography, spacing, borderRadius } from "../theme/designSystem";

export default function ChangePasswordPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        "New password must be at least 8 characters and include at least one letter and one number."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      const updated = response.data?.data?.user || { ...user, mustChangePassword: false };
      updateUser(updated);
      setSuccess("Password updated successfully! Redirecting...");
      setTimeout(() => {
        navigate(getDashboardPathForRole(updated.role), { replace: true });
      }, 600);
    } catch (err) {
      setError(
        err.response?.data?.error?.details?.[0]?.message ||
          err.response?.data?.error?.message ||
          err.message ||
          "Failed to change password"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: `linear-gradient(135deg, ${colors.sidebarBackground} 0%, ${colors.primaryGreen} 100%)`,
        fontFamily: typography.fontFamily,
        padding: spacing.xl,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "460px",
          background: colors.white,
          borderRadius: "16px",
          padding: "40px 36px",
          boxShadow: "0 20px 60px rgba(14, 37, 34, 0.3)",
        }}
      >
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
            <ShieldCheck size={28} color={colors.brightLime} />
          </div>
          <h1 style={{ fontSize: "22px", fontWeight: typography.bold, color: colors.mainDark, margin: "0 0 8px" }}>
            Set Your New Password
          </h1>
          <p style={{ fontSize: typography.bodyText, color: colors.mutedSecondary, margin: 0 }}>
            {user?.mustChangePassword
              ? "Your account uses a temporary password. Please choose a new personal password to continue."
              : "Update your account password"}
          </p>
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
            <span style={{ fontSize: typography.bodyText, color: colors.priorityText }}>{error}</span>
          </div>
        )}

        {success && (
          <div
            style={{
              padding: spacing.lg,
              background: "#D1FAE5",
              borderRadius: borderRadius.sm,
              marginBottom: spacing.xl,
              display: "flex",
              alignItems: "center",
              gap: spacing.md,
            }}
          >
            <CheckCircle size={18} color={colors.primaryGreen} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: typography.bodyText, color: colors.primaryGreen }}>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: spacing.lg }}>
            <label style={{ display: "block", fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: "8px" }}>
              Current / Temporary Password
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: spacing.md, padding: "0 16px", height: "48px", background: colors.metadataSurface, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}>
              <Lock size={18} color={colors.mutedSecondary} />
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                placeholder="Enter temporary or current password"
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: typography.bodyText, color: colors.mainDark }}
              />
            </div>
          </div>

          <div style={{ marginBottom: spacing.lg }}>
            <label style={{ display: "block", fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: "8px" }}>
              New Password
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: spacing.md, padding: "0 16px", height: "48px", background: colors.metadataSurface, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}>
              <Lock size={18} color={colors.mutedSecondary} />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="Min. 8 chars (letters & numbers)"
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: typography.bodyText, color: colors.mainDark }}
              />
            </div>
          </div>

          <div style={{ marginBottom: "24px" }}>
            <label style={{ display: "block", fontSize: typography.sectionHeading, fontWeight: typography.semiBold, color: colors.mainDark, marginBottom: "8px" }}>
              Confirm New Password
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: spacing.md, padding: "0 16px", height: "48px", background: colors.metadataSurface, border: `1px solid ${colors.subtleBorder}`, borderRadius: borderRadius.sm }}>
              <Lock size={18} color={colors.mutedSecondary} />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Re-enter new password"
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: typography.bodyText, color: colors.mainDark }}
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
            }}
          >
            {loading ? "Updating Password..." : "Update Password & Continue"}
          </button>
        </form>

        <div style={{ marginTop: "20px", textAlign: "center" }}>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login");
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "transparent",
              border: "none",
              color: colors.mutedSecondary,
              fontSize: typography.metadata,
              cursor: "pointer",
            }}
          >
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
