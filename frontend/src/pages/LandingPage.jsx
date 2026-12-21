import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  FilePlus2,
  ListChecks,
  RefreshCw,
  ArrowRight,
  Download,
  X,
  Menu,
  WifiOff,
  HelpCircle,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { useTranslation } from "../hooks/useTranslation";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { getDashboardPathForRole } from "../utils/roleHelpers";
import "./LandingPage.css";

function LocationPinMark() {
  return (
    <span className="ft-brand-mark" aria-hidden="true">
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 21s-6-5.35-6-11a6 6 0 1 1 12 0c0 5.65-6 11-6 11Z" />
        <circle cx="12" cy="10" r="2.2" fill="currentColor" />
      </svg>
    </span>
  );
}

function TopographicSchematic({ t }) {
  return (
    <div className="ft-schematic-frame">
      <div className="ft-schematic-topbar">
        <span>{t("landing.schematic.topLeft")}</span>
        <span>{t("landing.schematic.topRight")}</span>
      </div>

      <div className="ft-schematic-canvas">
        <svg
          className="ft-schematic-svg"
          viewBox="0 0 560 360"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Subtle notebook coordinate grid */}
          <defs>
            <pattern id="ft-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="rgba(247, 248, 241, 0.06)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="560" height="360" fill="url(#ft-grid)" />

          {/* Topographic contour lines */}
          <path
            d="M -30 92 C 70 40, 150 130, 250 86 C 340 46, 430 120, 590 66"
            fill="none"
            stroke="rgba(223, 250, 171, 0.16)"
            strokeWidth="1.25"
          />
          <path
            d="M -30 136 C 85 88, 170 175, 280 126 C 375 84, 455 154, 590 112"
            fill="none"
            stroke="rgba(223, 250, 171, 0.22)"
            strokeWidth="1.25"
          />
          <path
            d="M -20 192 C 95 144, 195 224, 308 176 C 405 134, 480 202, 590 162"
            fill="none"
            stroke="rgba(223, 250, 171, 0.18)"
            strokeWidth="1.25"
          />
          <path
            d="M -20 250 C 100 208, 220 282, 342 232 C 445 190, 500 245, 590 218"
            fill="none"
            stroke="rgba(223, 250, 171, 0.14)"
            strokeWidth="1.25"
          />
          <ellipse
            cx="420"
            cy="115"
            rx="92"
            ry="44"
            fill="none"
            stroke="rgba(31, 118, 95, 0.55)"
            strokeWidth="1.25"
          />
          <ellipse
            cx="420"
            cy="115"
            rx="52"
            ry="24"
            fill="none"
            stroke="rgba(223, 250, 171, 0.35)"
            strokeWidth="1.25"
          />

          {/* Dotted field route */}
          <path
            d="M 86 248 Q 175 186, 256 156 T 420 115"
            fill="none"
            stroke="#DFFAAB"
            strokeWidth="2.2"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />

          {/* Waypoint markers */}
          <circle cx="86" cy="248" r="6" fill="#1F765F" stroke="#DFFAAB" strokeWidth="2" />
          <circle cx="256" cy="156" r="5" fill="#142C24" stroke="#DFFAAB" strokeWidth="2" />
          <circle cx="420" cy="115" r="7" fill="#F59E0B" stroke="#F7F8F1" strokeWidth="2" />

          {/* Small map legend annotations */}
          <text
            x="246"
            y="142"
            fill="rgba(247, 248, 241, 0.72)"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="10"
          >
            WP-02
          </text>
          <text
            x="434"
            y="108"
            fill="#DFFAAB"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="10"
          >
            SITE MARKER
          </text>
        </svg>

        {/* Overlaid sample report card */}
        <div className="ft-schematic-card">
          <div className="ft-schematic-card-top">
            <span className="ft-sample-label">{t("landing.schematic.sampleLabel")}</span>
            <span className="ft-amber-badge">
              <span className="ft-amber-dot" aria-hidden="true" />
              {t("landing.schematic.savedOffline")}
            </span>
          </div>
          <div className="ft-schematic-card-title">{t("landing.schematic.sampleTitle")}</div>
          <div className="ft-schematic-card-meta">{t("landing.schematic.sampleMeta")}</div>
        </div>
      </div>

      <div className="ft-schematic-footer">
        {t("landing.schematic.disclaimer")}
      </div>
    </div>
  );
}

function CompassGraphic() {
  return (
    <svg
      className="ft-compass-graphic"
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="80" cy="80" r="68" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.35" />
      <circle cx="80" cy="80" r="50" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" strokeOpacity="0.5" />
      <path d="M80 6V22M80 138V154M6 80H22M138 80H154" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <polygon points="80,26 92,80 80,72 68,80" fill="#1F765F" />
      <polygon points="80,134 92,80 80,88 68,80" stroke="currentColor" strokeWidth="1.5" fill="rgba(20, 44, 36, 0.12)" />
      <circle cx="80" cy="80" r="5" fill="#142C24" />
      <text
        x="76"
        y="20"
        fill="currentColor"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="10"
        fontWeight="600"
      >
        N
      </text>
    </svg>
  );
}

const WORKFLOW_STEP_KEYS = [
  {
    number: "01",
    titleKey: "landing.workflow.step1.title",
    descKey: "landing.workflow.step1.desc",
    Icon: FilePlus2,
  },
  {
    number: "02",
    titleKey: "landing.workflow.step2.title",
    descKey: "landing.workflow.step2.desc",
    Icon: ListChecks,
  },
  {
    number: "03",
    titleKey: "landing.workflow.step3.title",
    descKey: "landing.workflow.step3.desc",
    Icon: RefreshCw,
  },
];

const FAQ_ITEM_KEYS = [
  {
    code: "Q01",
    questionKey: "landing.faq.q1",
    answerKey: "landing.faq.a1",
  },
  {
    code: "Q02",
    questionKey: "landing.faq.q2",
    answerKey: "landing.faq.a2",
  },
  {
    code: "Q03",
    questionKey: "landing.faq.q3",
    answerKey: "landing.faq.a3",
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();
  const { t } = useTranslation();
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const appPath = isAuthenticated ? getDashboardPathForRole(user?.role) : "/login";

  const handleInstallClick = async () => {
    setMobileMenuOpen(false);
    if (canInstall) {
      const result = await promptInstall();
      if (result?.outcome === "accepted") {
        setShowInstallHelp(false);
        return;
      }
    }
    setShowInstallHelp((prev) => !prev);
  };

  return (
    <div className="ft-landing">
      {mobileMenuOpen && (
        <>
          {/* Mobile Drawer Backdrop */}
          <div
            className="ft-mobile-backdrop open"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Mobile Slide-Out Sidebar Drawer */}
          <aside
            className="ft-mobile-drawer open"
            aria-label="Mobile navigation"
          >
            <div>
              <div className="ft-drawer-head">
                <div>
                  <Link
                    to="/"
                    className="ft-brand ft-brand-dark"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <LocationPinMark />
                    <span>FieldTracks</span>
                  </Link>
                  <div className="ft-drawer-subtitle">{t("landing.hero.label")}</div>
                </div>
                <button
                  type="button"
                  className="ft-drawer-close"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <div className="ft-drawer-section-label">WORKSPACE</div>

              <nav className="ft-drawer-nav">
                <a
                  href="#how-it-works"
                  className="ft-drawer-link ft-drawer-link-active"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <ListChecks size={17} strokeWidth={1.7} aria-hidden="true" />
                  <span>{t("landing.nav.howItWorks")}</span>
                </a>
                <a
                  href="#offline-mode"
                  className="ft-drawer-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <WifiOff size={17} strokeWidth={1.7} aria-hidden="true" />
                  <span>{t("landing.nav.offlineMode")}</span>
                </a>
                <a
                  href="#faq"
                  className="ft-drawer-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <HelpCircle size={17} strokeWidth={1.7} aria-hidden="true" />
                  <span>{t("landing.nav.faq")}</span>
                </a>
                <Link
                  to={appPath}
                  className="ft-drawer-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <ArrowRight size={17} strokeWidth={1.7} aria-hidden="true" />
                  <span>{t("landing.hero.ctaPrimary")}</span>
                </Link>
              </nav>
            </div>

            <div className="ft-drawer-footer">
              <div className="ft-drawer-status-card">
                <div className="ft-drawer-status-title">{t("landing.footer.tagline")}</div>
                <div className="ft-drawer-status-sub">{t("landing.spotlight.note")}</div>
              </div>
              {!isInstalled && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="ft-btn ft-drawer-install-btn"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>{t("common.installApp")}</span>
                </button>
              )}
            </div>
          </aside>
        </>
      )}

      {/* 1. Navigation */}
      <header className="ft-nav">
        <div className="ft-container ft-nav-inner">
          <div className="ft-nav-left">
            <button
              type="button"
              className="ft-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={19} aria-hidden="true" />
            </button>
            <Link to="/" className="ft-brand" aria-label="FieldTracks home">
              <LocationPinMark />
              <span>FieldTracks</span>
            </Link>
          </div>

          <nav className="ft-nav-links-wrap" aria-label="Primary navigation">
            <ul className="ft-nav-links">
              <li>
                <a href="#how-it-works" className="ft-nav-link">
                  {t("landing.nav.howItWorks")}
                </a>
              </li>
              <li>
                <a href="#offline-mode" className="ft-nav-link">
                  {t("landing.nav.offlineMode")}
                </a>
              </li>
              <li>
                <a href="#faq" className="ft-nav-link">
                  {t("landing.nav.faq")}
                </a>
              </li>
            </ul>
          </nav>

          <div className="ft-nav-actions">
            <LanguageSwitcher variant="compact" />
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="ft-btn ft-btn-primary ft-btn-nav"
              >
                <Download size={15} aria-hidden="true" />
                <span>{t("common.installApp")}</span>
              </button>
            )}
          </div>
        </div>

        {showInstallHelp && !isInstalled && (
          <div className="ft-install-hint" role="status">
            <div className="ft-container ft-install-hint-inner">
              <span>
                {isInstalled
                  ? t("landing.installHint.alreadyInstalled")
                  : t("landing.installHint.instructions")}
              </span>
              <div className="ft-install-hint-actions">
                <Link to={appPath} className="ft-install-hint-link">
                  {t("common.openApp")}
                </Link>
                <button
                  type="button"
                  onClick={() => setShowInstallHelp(false)}
                  aria-label="Close install instructions"
                  className="ft-install-hint-close"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2 & 3. Hero + Topographic Schematic */}
        <section className="ft-hero">
          <div className="ft-container ft-hero-grid">
            <div className="ft-hero-copy">
              <span className="ft-section-label">{t("landing.hero.label")}</span>
              <h1 className="ft-hero-title">
                {t("landing.hero.titleLine1")}
                <span className="ft-hero-title-accent">{t("landing.hero.titleLine2")}</span>
              </h1>
              <p className="ft-hero-desc">
                {t("landing.hero.desc")}
              </p>
              <div className="ft-hero-actions">
                <Link to={appPath} className="ft-btn ft-btn-primary">
                  <span>{t("landing.hero.ctaPrimary")}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a href="#how-it-works" className="ft-btn ft-btn-outline">
                  {t("landing.hero.ctaSecondary")}
                </a>
              </div>
            </div>

            <TopographicSchematic t={t} />
          </div>
        </section>

        {/* 4. Capability Strip */}
        <section className="ft-strip" aria-label="Core capabilities">
          <div className="ft-container ft-strip-inner">
            <span className="ft-section-label">{t("landing.strip.label")}</span>
            <p className="ft-strip-list">{t("landing.strip.list")}</p>
          </div>
        </section>

        {/* 5. Workflow */}
        <section id="how-it-works" className="ft-workflow">
          <div className="ft-container">
            <div className="ft-section-header">
              <span className="ft-section-label">{t("landing.workflow.label")}</span>
              <h2 className="ft-section-title">{t("landing.workflow.title")}</h2>
            </div>

            <div className="ft-workflow-grid">
              {WORKFLOW_STEP_KEYS.map(({ number, titleKey, descKey, Icon }) => (
                <article key={number} className="ft-workflow-card">
                  <div className="ft-workflow-card-head">
                    <span className="ft-step-num">{number}</span>
                    <span className="ft-step-icon" aria-hidden="true">
                      <Icon size={19} strokeWidth={1.8} />
                    </span>
                  </div>
                  <h3 className="ft-workflow-card-title">{t(titleKey)}</h3>
                  <p className="ft-workflow-card-desc">{t(descKey)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Offline Spotlight */}
        <section id="offline-mode" className="ft-spotlight">
          <div className="ft-container ft-spotlight-grid">
            <div>
              <span className="ft-section-label">{t("landing.spotlight.label")}</span>
              <h2 className="ft-spotlight-title">{t("landing.spotlight.title")}</h2>
              <p className="ft-spotlight-desc">
                {t("landing.spotlight.desc")}
              </p>
              <p className="ft-spotlight-note">
                <span className="ft-amber-dot" aria-hidden="true" />
                {t("landing.spotlight.note")}
              </p>
            </div>

            <div className="ft-sync-panel" aria-label="Example Sync Center panel">
              <div className="ft-sync-panel-header">
                <span className="ft-sync-panel-title">{t("landing.syncPanel.title")}</span>
                <span className="ft-sync-panel-tag">{t("landing.syncPanel.tag")}</span>
              </div>

              <div className="ft-sync-list">
                <div className="ft-sync-row">
                  <div>
                    <div className="ft-sync-item-title">{t("landing.syncPanel.item1Title")}</div>
                    <div className="ft-sync-item-meta">{t("landing.syncPanel.item1Meta")}</div>
                  </div>
                  <span className="ft-amber-badge">
                    <span className="ft-amber-dot" aria-hidden="true" />
                    {t("landing.syncPanel.item1Badge")}
                  </span>
                </div>

                <div className="ft-sync-row">
                  <div>
                    <div className="ft-sync-item-title">{t("landing.syncPanel.item2Title")}</div>
                    <div className="ft-sync-item-meta">{t("landing.syncPanel.item2Meta")}</div>
                  </div>
                  <span className="ft-synced-badge">
                    <span className="ft-synced-dot" aria-hidden="true" />
                    {t("landing.syncPanel.item2Badge")}
                  </span>
                </div>
              </div>

              <div className="ft-sync-panel-footer">
                {t("landing.syncPanel.footer")}
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ */}
        <section id="faq" className="ft-faq">
          <div className="ft-container">
            <div className="ft-section-header">
              <span className="ft-section-label">{t("landing.faq.label")}</span>
              <h2 className="ft-section-title">{t("landing.faq.title")}</h2>
            </div>

            <div className="ft-faq-list">
              {FAQ_ITEM_KEYS.map(({ code, questionKey, answerKey }) => (
                <article key={code} className="ft-faq-item">
                  <span className="ft-section-label">{code}</span>
                  <h3 className="ft-faq-q">{t(questionKey)}</h3>
                  <p className="ft-faq-a">{t(answerKey)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Closing Section */}
        <section className="ft-closing">
          <div className="ft-container ft-closing-inner">
            <div className="ft-closing-copy">
              <span className="ft-section-label">{t("landing.closing.label")}</span>
              <h2 className="ft-closing-title">{t("landing.closing.title")}</h2>
              <div className="ft-closing-actions">
                <Link to={appPath} className="ft-btn ft-btn-dark">
                  <span>{t("landing.hero.ctaPrimary")}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <CompassGraphic />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="ft-footer">
        <div className="ft-container ft-footer-inner">
          <div className="ft-footer-brand-wrap">
            <Link to="/" className="ft-brand">
              <LocationPinMark />
              <span>FieldTracks</span>
            </Link>
            <p className="ft-footer-tagline">{t("landing.footer.tagline")}</p>
          </div>

          <ul className="ft-footer-links">
            <li>
              <a href="#how-it-works" className="ft-footer-link">
                {t("landing.nav.howItWorks")}
              </a>
            </li>
            <li>
              <a href="#offline-mode" className="ft-footer-link">
                {t("landing.nav.offlineMode")}
              </a>
            </li>
            <li>
              <a href="#faq" className="ft-footer-link">
                {t("landing.nav.faq")}
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
