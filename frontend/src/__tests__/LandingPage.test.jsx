import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import LandingPage from "../pages/LandingPage";

function renderLanding({ isAuthenticated = false, user = null } = {}) {
  return render(
    <AuthContext.Provider
      value={{
        user,
        token: isAuthenticated ? "token" : null,
        refreshToken: null,
        loading: false,
        login: vi.fn(),
        logout: vi.fn(),
        updateUser: vi.fn(),
        isAuthenticated,
      }}
    >
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("FieldTracks Landing Page", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders all required sections, copy, and illustrative notices", () => {
    renderLanding();

    // Navigation & Hero
    expect(screen.getAllByText("FieldTracks").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("OFFLINE-FIRST ISSUE TRACKING")).toBeInTheDocument();
    expect(screen.getByText("Work happens")).toBeInTheDocument();
    expect(screen.getByText("off the grid.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Report and track field issues wherever the work takes you. Keep going offline, then sync when you’re back in range."
      )
    ).toBeInTheDocument();

    // Hero schematic
    expect(screen.getByText("SAMPLE REPORT")).toBeInTheDocument();
    expect(screen.getByText("Access road blocked")).toBeInTheDocument();
    expect(screen.getByText("Saved offline")).toBeInTheDocument();
    expect(screen.getByText(/not a live map feature/i)).toBeInTheDocument();

    // Capability strip
    expect(screen.getByText("BUILT FOR LOW-SIGNAL WORK")).toBeInTheDocument();
    expect(screen.getByText("Report offline · Track status · Sync later.")).toBeInTheDocument();

    // Workflow
    expect(screen.getByText("From first report to resolution.")).toBeInTheDocument();
    expect(screen.getByText("Capture the issue")).toBeInTheDocument();
    expect(screen.getByText("Follow its status")).toBeInTheDocument();
    expect(screen.getByText("Sync when you reconnect")).toBeInTheDocument();

    // Offline spotlight & Sync Center preview
    expect(screen.getByText("No signal? Keep working.")).toBeInTheDocument();
    expect(screen.getByText("Waiting to sync")).toBeInTheDocument();
    expect(screen.getByText("Synced")).toBeInTheDocument();

    // FAQ with visible answers
    expect(screen.getByText("Field questions.")).toBeInTheDocument();
    expect(screen.getByText("Can I report an issue without internet?")).toBeInTheDocument();
    expect(screen.getByText("How do I add an issue location?")).toBeInTheDocument();
    expect(screen.getByText("How can I tell whether a report has synced?")).toBeInTheDocument();

    // Closing & Footer
    expect(screen.getByText("Take FieldTracks with you.")).toBeInTheDocument();
    expect(screen.getByText("Offline field issue tracking")).toBeInTheDocument();
  });

  it("shows Install app in the nav before install and hides it once installed", () => {
    const { unmount } = renderLanding({ isAuthenticated: false });
    expect(screen.getByRole("button", { name: /install app/i })).toBeInTheDocument();
    const openLinks = screen.getAllByRole("link", { name: /open fieldtracks/i });
    expect(openLinks).toHaveLength(2);
    openLinks.forEach((link) => {
      expect(link).toHaveAttribute("href", "/login");
    });

    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.queryByRole("button", { name: /install app/i })).not.toBeInTheDocument();
    unmount();

    // Remains hidden across reloads on the same device
    renderLanding({
      isAuthenticated: true,
      user: { id: "u1", role: "admin", accountStatus: "active" },
    });
    expect(screen.queryByRole("button", { name: /install app/i })).not.toBeInTheDocument();
    const authedLinks = screen.getAllByRole("link", { name: /open fieldtracks/i });
    authedLinks.forEach((link) => {
      expect(link).toHaveAttribute("href", "/admin/dashboard");
    });
  });

  it("opens and closes the slide-out mobile navigation drawer", () => {
    renderLanding({ isAuthenticated: false });

    expect(screen.queryByRole("complementary", { name: /mobile navigation/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /open navigation menu/i }));
    expect(screen.getByRole("complementary", { name: /mobile navigation/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /close navigation menu/i }));
    expect(screen.queryByRole("complementary", { name: /mobile navigation/i })).not.toBeInTheDocument();
  });
});
