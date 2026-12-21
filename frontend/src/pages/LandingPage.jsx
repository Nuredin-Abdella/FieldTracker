import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FilePlus2, ListChecks, RefreshCw, ArrowRight, Download, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { usePWAInstall } from "../hooks/usePWAInstall";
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

function TopographicSchematic() {
  return (
    <div className="ft-schematic-frame">
      <div className="ft-schematic-topbar">
        <span>FIELD SECTOR // 04-B</span>
        <span>ROUTE LOG · OFFLINE</span>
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
            <span className="ft-sample-label">SAMPLE REPORT</span>
            <span className="ft-amber-badge">
              <span className="ft-amber-dot" aria-hidden="true" />
              Saved offline
            </span>
          </div>
          <div className="ft-schematic-card-title">Access road blocked</div>
          <div className="ft-schematic-card-meta">Queued on device · Ready to sync</div>
        </div>
      </div>

      <div className="ft-schematic-footer">
        Illustrative schematic — not a live map feature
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

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Capture the issue",
    description:
      "Log a title, category, priority, description, and street address or GPS coordinates even when you have no internet connection.",
    Icon: FilePlus2,
  },
  {
    number: "02",
    title: "Follow its status",
    description:
      "Check where each report stands as it moves from draft or submitted through assignment, in progress, and resolution.",
    Icon: ListChecks,
  },
  {
    number: "03",
    title: "Sync when you reconnect",
    description:
      "Changes saved on your device queue safely offline and upload automatically when connectivity returns, or manually in the Sync Center.",
    Icon: RefreshCw,
  },
];

const FAQ_ITEMS = [
  {
    code: "Q01",
    question: "Can I report an issue without internet?",
    answer:
      "Yes. Reports created or updated while offline are saved locally on your device so field teams can keep working without a signal and upload later.",
  },
  {
    code: "Q02",
    question: "How do I add an issue location?",
    answer:
      "Type a street or site address directly in the report form, or capture your device’s GPS coordinates when location access is available.",
  },
  {
    code: "Q03",
    question: "How can I tell whether a report has synced?",
    answer:
      "Each report shows its sync status badge, and the Sync Center lists any reports still waiting to upload alongside completed syncs.",
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const appPath = isAuthenticated ? getDashboardPathForRole(user?.role) : "/login";

  const handleInstallClick = async () => {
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
      {/* 1. Navigation */}
      <header className="ft-nav">
        <div className="ft-container ft-nav-inner">
          <Link to="/" className="ft-brand" aria-label="FieldTracks home">
            <LocationPinMark />
            <span>FieldTracks</span>
          </Link>

          <nav className="ft-nav-right" aria-label="Primary navigation">
            <ul className="ft-nav-links">
              <li>
                <a href="#how-it-works" className="ft-nav-link">
                  How it works
                </a>
              </li>
              <li>
                <a href="#offline-mode" className="ft-nav-link">
                  Offline mode
                </a>
              </li>
              <li>
                <a href="#faq" className="ft-nav-link">
                  FAQ
                </a>
              </li>
            </ul>
            <button
              type="button"
              onClick={handleInstallClick}
              className="ft-btn ft-btn-primary ft-btn-nav"
            >
              <Download size={15} aria-hidden="true" />
              <span>Install app</span>
            </button>
          </nav>
        </div>

        {showInstallHelp && (
          <div className="ft-install-hint" role="status">
            <div className="ft-container ft-install-hint-inner">
              <span>
                {isInstalled
                  ? "FieldTracks is already installed on this device."
                  : "To install FieldTracks, click the install icon in your browser’s address bar (or Share → Add to Home Screen on iOS)."}
              </span>
              <div className="ft-install-hint-actions">
                <Link to={appPath} className="ft-install-hint-link">
                  Open app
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
              <span className="ft-section-label">OFFLINE-FIRST ISSUE TRACKING</span>
              <h1 className="ft-hero-title">
                Work happens
                <span className="ft-hero-title-accent">off the grid.</span>
              </h1>
              <p className="ft-hero-desc">
                Report and track field issues wherever the work takes you. Keep going offline,
                then sync when you’re back in range.
              </p>
              <div className="ft-hero-actions">
                <Link to={appPath} className="ft-btn ft-btn-primary">
                  <span>Open FieldTracks</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a href="#how-it-works" className="ft-btn ft-btn-outline">
                  See how it works
                </a>
              </div>
            </div>

            <TopographicSchematic />
          </div>
        </section>

        {/* 4. Capability Strip */}
        <section className="ft-strip" aria-label="Core capabilities">
          <div className="ft-container ft-strip-inner">
            <span className="ft-section-label">BUILT FOR LOW-SIGNAL WORK</span>
            <p className="ft-strip-list">Report offline · Track status · Sync later.</p>
          </div>
        </section>

        {/* 5. Workflow */}
        <section id="how-it-works" className="ft-workflow">
          <div className="ft-container">
            <div className="ft-section-header">
              <span className="ft-section-label">WORKFLOW // 01–03</span>
              <h2 className="ft-section-title">From first report to resolution.</h2>
            </div>

            <div className="ft-workflow-grid">
              {WORKFLOW_STEPS.map(({ number, title, description, Icon }) => (
                <article key={number} className="ft-workflow-card">
                  <div className="ft-workflow-card-head">
                    <span className="ft-step-num">{number}</span>
                    <span className="ft-step-icon" aria-hidden="true">
                      <Icon size={19} strokeWidth={1.8} />
                    </span>
                  </div>
                  <h3 className="ft-workflow-card-title">{title}</h3>
                  <p className="ft-workflow-card-desc">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Offline Spotlight */}
        <section id="offline-mode" className="ft-spotlight">
          <div className="ft-container ft-spotlight-grid">
            <div>
              <span className="ft-section-label">OFFLINE MODE &amp; SYNC CENTER</span>
              <h2 className="ft-spotlight-title">No signal? Keep working.</h2>
              <p className="ft-spotlight-desc">
                While your device is offline, every new or updated report is saved locally on the
                device. Open the Sync Center at any time to see what is waiting to upload and what
                has already synced.
              </p>
              <p className="ft-spotlight-note">
                <span className="ft-amber-dot" aria-hidden="true" />
                Saved locally until your connection returns
              </p>
            </div>

            <div className="ft-sync-panel" aria-label="Example Sync Center panel">
              <div className="ft-sync-panel-header">
                <span className="ft-sync-panel-title">Sync Center</span>
                <span className="ft-sync-panel-tag">Example preview</span>
              </div>

              <div className="ft-sync-list">
                <div className="ft-sync-row">
                  <div>
                    <div className="ft-sync-item-title">Culvert drainage washout</div>
                    <div className="ft-sync-item-meta">Saved on device · Queued for upload</div>
                  </div>
                  <span className="ft-amber-badge">
                    <span className="ft-amber-dot" aria-hidden="true" />
                    Waiting to sync
                  </span>
                </div>

                <div className="ft-sync-row">
                  <div>
                    <div className="ft-sync-item-title">North gate latch repair</div>
                    <div className="ft-sync-item-meta">Uploaded to server · Up to date</div>
                  </div>
                  <span className="ft-synced-badge">
                    <span className="ft-synced-dot" aria-hidden="true" />
                    Synced
                  </span>
                </div>
              </div>

              <div className="ft-sync-panel-footer">
                1 pending upload · Uploads automatically when back online
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ */}
        <section id="faq" className="ft-faq">
          <div className="ft-container">
            <div className="ft-section-header">
              <span className="ft-section-label">REFERENCE NOTES</span>
              <h2 className="ft-section-title">Field questions.</h2>
            </div>

            <div className="ft-faq-list">
              {FAQ_ITEMS.map(({ code, question, answer }) => (
                <article key={code} className="ft-faq-item">
                  <span className="ft-section-label">{code}</span>
                  <h3 className="ft-faq-q">{question}</h3>
                  <p className="ft-faq-a">{answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Closing Section */}
        <section className="ft-closing">
          <div className="ft-container ft-closing-inner">
            <div className="ft-closing-copy">
              <span className="ft-section-label">READY FOR THE FIELD</span>
              <h2 className="ft-closing-title">Take FieldTracks with you.</h2>
              <div className="ft-closing-actions">
                <Link to={appPath} className="ft-btn ft-btn-dark">
                  <span>Open FieldTracks</span>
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
            <p className="ft-footer-tagline">Offline field issue tracking</p>
          </div>

          <ul className="ft-footer-links">
            <li>
              <a href="#how-it-works" className="ft-footer-link">
                How it works
              </a>
            </li>
            <li>
              <a href="#offline-mode" className="ft-footer-link">
                Offline mode
              </a>
            </li>
            <li>
              <a href="#faq" className="ft-footer-link">
                FAQ
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
