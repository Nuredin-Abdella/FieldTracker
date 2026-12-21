import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider } from "../context/LanguageContext";
import { AuthContext } from "../context/AuthContext";
import { TRANSLATIONS, LANGUAGE_STORAGE_KEY } from "../i18n";
import { formatStatusForDisplay } from "../utils/statusHelpers";
import { formatCategoryForDisplay } from "../utils/categoryHelpers";
import { formatRoleLabel } from "../utils/roleHelpers";
import LandingPage from "../pages/LandingPage";
import LoginPage from "../pages/LoginPage";

function renderWithLanguage(ui) {
  return render(
    <LanguageProvider>
      <AuthContext.Provider
        value={{
          user: null,
          token: null,
          refreshToken: null,
          loading: false,
          login: vi.fn(),
          logout: vi.fn(),
          updateUser: vi.fn(),
          isAuthenticated: false,
        }}
      >
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthContext.Provider>
    </LanguageProvider>
  );
}

describe("Multilingual Support (English, Afaan Oromoo, Amharic)", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
  });

  it("has complete translation key parity across en, om, and am", () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const omKeys = Object.keys(TRANSLATIONS.om).sort();
    const amKeys = Object.keys(TRANSLATIONS.am).sort();

    expect(omKeys).toEqual(enKeys);
    expect(amKeys).toEqual(enKeys);
  });

  it("translates status, category, and role helpers for en, om, and am", () => {
    expect(formatStatusForDisplay("in_progress", "en")).toBe("In Progress");
    expect(formatStatusForDisplay("in_progress", "om")).toBe("Hojii Irra Jira");
    expect(formatStatusForDisplay("in_progress", "am")).toBe("በሂደት ላይ");

    expect(formatCategoryForDisplay("broken_water_point", "om")).toBe("Bakka Bishaanii Caccabe");
    expect(formatCategoryForDisplay("broken_water_point", "am")).toBe("የተሰበረ የውሃ ቦታ");

    expect(formatRoleLabel("field_worker", "om")).toBe("Hojjetaa Dirree");
    expect(formatRoleLabel("field_worker", "am")).toBe("የመስክ ሰራተኛ");
  });

  it("switches LandingPage between English, Afaan Oromoo, and Amharic and persists choice", () => {
    renderWithLanguage(<LandingPage />);

    expect(screen.getByText("Work happens")).toBeInTheDocument();

    const select = screen.getByRole("combobox", { name: /language/i });
    fireEvent.change(select, { target: { value: "om" } });

    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("om");
    expect(document.documentElement.lang).toBe("om");
    expect(screen.getByText("Hojiin dirree")).toBeInTheDocument();
    expect(screen.getByText("interneetii malee itti fufa.")).toBeInTheDocument();

    fireEvent.change(select, { target: { value: "am" } });
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("am");
    expect(document.documentElement.lang).toBe("am");
    expect(screen.getByText("ስራ የሚሰራው")).toBeInTheDocument();
    expect(screen.getByText("ያለ ኢንተርኔትም ነው።")).toBeInTheDocument();
  });

  it("switches LoginPage text when changing language to Afaan Oromoo or Amharic", () => {
    renderWithLanguage(<LoginPage />);

    expect(screen.getByText("Welcome back")).toBeInTheDocument();

    const select = screen.getByRole("combobox", { name: /language/i });
    fireEvent.change(select, { target: { value: "om" } });
    expect(screen.getByText("Baga nagaan deebitan")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seeni" })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: "am" } });
    expect(screen.getByText("እንኳን ደህና መጡ")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ግባ" })).toBeInTheDocument();
  });
});
