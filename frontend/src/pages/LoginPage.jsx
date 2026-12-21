import React, { useState, useEffect } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { Mail, Lock, AlertCircle, Loader, WifiOff, ArrowLeft } from "lucide-react";
import { authAPI } from "../services/api";
import OfflineAuthStore from "../services/offline/OfflineAuthStore";
import { useAuth } from "../hooks/useAuth";
import { useTranslation } from "../hooks/useTranslation";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { getDashboardPathForRole } from "../utils/roleHelpers";
import { colors, typography, spacing, borderRadius } from "../theme/designSystem";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false
  );
  const { login, isAuthenticated, user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isAuthenticated) {
    if (user?.mustChangePassword) {
      return <Navigate to="/change-password" replace />;
    }
    return <Navigate to={getDashboardPathForRole(user?.role)} replace />;
  }

  const completeLogin = (loggedInUser, accessToken, refreshToken) => {
    login(loggedInUser, accessToken, refreshToken);
    if (loggedInUser.mustChangePassword) {
      navigate("/change-password", { replace: true });
    } else {
      navigate(getDashboardPathForRole(loggedInUser.role), { replace: true });
    }
  };

  const tryOfflineLogin = async () => {
    const offlineResult = await OfflineAuthStore.verifyCredentials(email, password);
    if (offlineResult.status === "ok") {
      completeLogin(
        offlineResult.user,
        offlineResult.accessToken,
        offlineResult.refreshToken
      );
      return true;
    }
    if (offlineResult.status === "invalid_password") {
      setError(t("auth.invalidCredentials"));
      return false;
    }
    setError(t("auth.offlineNeedFirstLogin"));
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        await tryOfflineLogin();
        return;
      }

      const response = await authAPI.login({ email, password });
      const { user: loggedInUser, accessToken, refreshToken } = response.data.data;
      await OfflineAuthStore.saveCredentials({
        email,
        password,
        user: loggedInUser,
        accessToken,
        refreshToken,
      });
      completeLogin(loggedInUser, accessToken, refreshToken);
    } catch (err) {
      const isNetworkFailure =
        !err.response ||
        err.isOffline ||
        (typeof navigator !== "undefined" && navigator.onLine === false);

      if (isNetworkFailure) {
        await tryOfflineLogin();
        return;
      }

      setError(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          err.message ||
          t("auth.loginFailed")
      );
    } finally {
      setLoading(false);
    }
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
          maxWidth: "420px",
        }}
      >
        <div style={{ marginBottom: "20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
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
            {t("auth.welcomeBack")}
          </h1>
          <p style={{
            fontSize: typography.bodyText,
            color: colors.mutedSecondary,
            margin: 0,
          }}>
            {t("auth.signInSubtitle")}
          </p>
        </div>

        {isOffline && (
          <div style={{
            padding: spacing.md,
            background: "#FEF3C7",
            border: "1px solid #F59E0B",
            borderRadius: borderRadius.sm,
            marginBottom: spacing.xl,
            display: "flex",
            alignItems: "center",
            gap: spacing.md,
          }}>
            <WifiOff size={18} color="#B45309" />
            <span style={{
              fontSize: typography.metadata,
              color: "#92400E",
            }}>
              {OfflineAuthStore.hasAnyCachedAccount()
                ? t("auth.offlineCached")
                : t("auth.offlineUncached")}
            </span>
          </div>
        )}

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

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: spacing.xl }}>
            <label style={{
              display: "block",
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: "8px",
            }}>
              {t("auth.email")}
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

          <div style={{ marginBottom: "24px" }}>
            <label style={{
              display: "block",
              fontSize: typography.sectionHeading,
              fontWeight: typography.semiBold,
              color: colors.mainDark,
              marginBottom: "8px",
            }}>
              {t("auth.password")}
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
                <span>{t("auth.signingIn")}</span>
              </>
            ) : (
              t("auth.signIn")
            )}
          </button>
        </form>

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
            {t("auth.noAccount")}{" "}
            <Link
              to="/register"
              style={{
                color: colors.primaryGreen,
                fontWeight: typography.semiBold,
                textDecoration: "none",
              }}
            >
              {t("auth.registerHere")}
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
