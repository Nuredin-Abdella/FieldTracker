import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import LoginPage from "../pages/LoginPage";
import OfflineAuthStore from "../services/offline/OfflineAuthStore";
import { authAPI } from "../services/api";

vi.mock("../services/api", () => ({
  authAPI: {
    login: vi.fn(),
    getMe: vi.fn(),
  },
  adminAPI: {},
  reportAPI: {},
  syncAPI: {},
}));

vi.mock("../services/offline/OfflineWarmup", () => ({
  warmupOfflineData: vi.fn(),
}));

describe("OfflineAuthStore & LoginPage Offline Sign-In", () => {
  const originalOnLine = navigator.onLine;

  beforeEach(() => {
    localStorage.clear();
    OfflineAuthStore.clearAll();
    vi.clearAllMocks();
    Object.defineProperty(navigator, "onLine", {
      value: true,
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(navigator, "onLine", {
      value: originalOnLine,
      configurable: true,
    });
  });

  it("verifies salted password hashes without storing plaintext passwords", async () => {
    await OfflineAuthStore.saveCredentials({
      email: "Worker@Example.com",
      password: "Password123",
      user: { id: "u1", email: "worker@example.com", role: "field_worker", accountStatus: "active" },
      accessToken: "jwt-abc",
      refreshToken: "ref-xyz",
    });

    const rawStorage = localStorage.getItem("fieldtracks_offline_credentials");
    expect(rawStorage).not.toContain("Password123");

    const ok = await OfflineAuthStore.verifyCredentials("worker@example.com", "Password123");
    expect(ok.status).toBe("ok");
    expect(ok.user.id).toBe("u1");

    const bad = await OfflineAuthStore.verifyCredentials("worker@example.com", "WrongPass");
    expect(bad.status).toBe("invalid_password");

    const missing = await OfflineAuthStore.verifyCredentials("other@example.com", "Password123");
    expect(missing.status).toBe("not_found");
  });

  it("logs in offline using cached credentials after one online login", async () => {
    authAPI.login.mockResolvedValueOnce({
      data: {
        data: {
          user: {
            id: "w1",
            email: "worker@field.test",
            role: "field_worker",
            accountStatus: "active",
          },
          accessToken: "token-1",
          refreshToken: "refresh-1",
        },
      },
    });

    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/worker/dashboard" element={<div>Worker Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.change(screen.getByPlaceholderText("your@example.com"), {
      target: { value: "worker@field.test" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "Secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Worker Dashboard")).toBeInTheDocument();
    });

    unmount();
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    // Go offline and sign in again
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/worker/dashboard" element={<div>Worker Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByRole("link", { name: /back to site/i })).toHaveAttribute("href", "/");
    expect(screen.getByText(/Offline mode/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("your@example.com"), {
      target: { value: "worker@field.test" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "Secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Worker Dashboard")).toBeInTheDocument();
    });
    expect(authAPI.login).toHaveBeenCalledTimes(1);
  });

  it("shows a helpful message instead of Network Error for uncached accounts offline", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.change(screen.getByPlaceholderText("your@example.com"), {
      target: { value: "newuser@field.test" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "Secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/Sign in once while online/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Network Error/i)).not.toBeInTheDocument();
  });
});
