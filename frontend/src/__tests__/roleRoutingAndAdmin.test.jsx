import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ProtectedRoute } from '../components/ProtectedRoute';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminRegistrationsPage from '../pages/admin/AdminRegistrationsPage';
import { authAPI, adminAPI } from '../services/api';

vi.mock('../services/api', () => ({
  authAPI: {
    login: vi.fn(),
    register: vi.fn(),
    getMe: vi.fn(),
    changePassword: vi.fn(),
    getUsers: vi.fn()
  },
  adminAPI: {
    getDashboardStats: vi.fn(),
    getRecentUsers: vi.fn(),
    getRecentActivity: vi.fn(),
    getRegistrations: vi.fn(),
    getReports: vi.fn(),
    getUsers: vi.fn(),
    approveRegistration: vi.fn(),
    rejectRegistration: vi.fn(),
    updateUserStatus: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn()
  },
  reportAPI: {
    getReports: vi.fn()
  },
  syncAPI: {
    sync: vi.fn(),
    getStatus: vi.fn()
  }
}));

function renderWithAuth(ui, { user = null, isAuthenticated = false, initialEntries = ['/'] } = {}) {
  const login = vi.fn();
  const logout = vi.fn();
  const updateUser = vi.fn();

  return render(
    <AuthContext.Provider
      value={{
        user,
        token: isAuthenticated ? 'test-token' : null,
        refreshToken: null,
        loading: false,
        login,
        logout,
        updateUser,
        isAuthenticated
      }}
    >
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Role-Based Routing, Public Registration & Admin Dashboard UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects authenticated users on /login based on verified role', () => {
    renderWithAuth(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/dashboard" element={<div>Admin Dashboard View</div>} />
      </Routes>,
      {
        isAuthenticated: true,
        user: { id: '1', email: 'admin@test.com', role: 'admin', accountStatus: 'active' },
        initialEntries: ['/login']
      }
    );
    expect(screen.getByText('Admin Dashboard View')).toBeInTheDocument();
  });

  it('blocks Field Workers and Coordinators from accessing Admin routes', () => {
    renderWithAuth(
      <Routes>
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <div>Secret Admin Area</div>
            </ProtectedRoute>
          }
        />
        <Route path="/coordinator/dashboard" element={<div>Coordinator Dashboard View</div>} />
      </Routes>,
      {
        isAuthenticated: true,
        user: { id: '2', email: 'coord@test.com', role: 'coordinator', accountStatus: 'active' },
        initialEntries: ['/admin/dashboard']
      }
    );
    expect(screen.queryByText('Secret Admin Area')).not.toBeInTheDocument();
    expect(screen.getByText('Coordinator Dashboard View')).toBeInTheDocument();

    renderWithAuth(
      <Routes>
        <Route
          path="/coordinator/dashboard"
          element={
            <ProtectedRoute allowedRoles={['coordinator']}>
              <div>Coordinator Only</div>
            </ProtectedRoute>
          }
        />
        <Route path="/worker/dashboard" element={<div>Worker Dashboard View</div>} />
      </Routes>,
      {
        isAuthenticated: true,
        user: { id: '3', email: 'worker@test.com', role: 'field_worker', accountStatus: 'active' },
        initialEntries: ['/coordinator/dashboard']
      }
    );
    expect(screen.queryByText('Coordinator Only')).not.toBeInTheDocument();
    expect(screen.getByText('Worker Dashboard View')).toBeInTheDocument();
  });

  it('renders public registration without role selector and shows pending approval message on submit', async () => {
    authAPI.register.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          user: { id: 'w1', email: 'jane@example.com', role: 'field_worker', accountStatus: 'pending' },
          requiresApproval: true
        }
      }
    });

    renderWithAuth(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      { initialEntries: ['/register'] }
    );

    // Ensure Back to site link is present and only the Language selector (no role selector) is exposed
    expect(screen.getByRole('link', { name: /Back to site/i })).toHaveAttribute('href', '/');
    const comboboxes = screen.getAllByRole('combobox');
    expect(comboboxes).toHaveLength(1);
    expect(comboboxes[0]).toHaveAttribute('aria-label', 'Language');

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Jane Worker' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText(/^Password \*/i), { target: { value: 'StrongPass123' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: 'StrongPass123' } });

    fireEvent.click(screen.getByRole('button', { name: /Submit Registration/i }));

    await waitFor(() => {
      expect(screen.getByText(/Registration Pending Approval/i)).toBeInTheDocument();
    });
    expect(authAPI.register).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: 'Jane Worker',
        email: 'jane@example.com'
      })
    );
  });

  it('renders real PostgreSQL stats on AdminDashboardPage', async () => {
    adminAPI.getDashboardStats.mockResolvedValue({
      data: {
        data: {
          users: { total: 14, admins: 2, coordinators: 3, fieldWorkers: 9, active: 10, pending: 2, rejected: 1, suspended: 1 },
          reports: { total: 22, draft: 3, submitted: 5, assigned: 4, inProgress: 4, resolved: 5, rejected: 1 },
          sync: { pendingOperations: 2, successfulOperations: 19, failedOperations: 1, conflictOperations: 0 }
        }
      }
    });
    adminAPI.getRecentUsers.mockResolvedValue({ data: { data: [] } });
    adminAPI.getRegistrations.mockResolvedValue({ data: { data: { users: [] } } });
    adminAPI.getReports.mockResolvedValue({ data: { data: { reports: [] } } });
    adminAPI.getRecentActivity.mockResolvedValue({ data: { data: { adminLogs: [], reportLogs: [] } } });

    renderWithAuth(
      <Routes>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
      </Routes>,
      {
        isAuthenticated: true,
        user: { id: 'a1', email: 'admin@test.com', role: 'admin', fullName: 'Alice Admin', accountStatus: 'active' },
        initialEntries: ['/admin/dashboard']
      }
    );

    await waitFor(() => {
      expect(screen.getByText('Administrator Overview')).toBeInTheDocument();
    });
    expect(screen.getByText('22')).toBeInTheDocument();
    expect(screen.getAllByText('14').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('19').length).toBeGreaterThanOrEqual(1);
  });

  it('renders AdminUsersPage with role/status badges and AdminRegistrationsPage approve flow', async () => {
    adminAPI.getDashboardStats.mockResolvedValue({ data: { data: { users: { pending: 1 } } } });
    adminAPI.getUsers.mockResolvedValue({
      data: {
        data: {
          users: [
            {
              id: 'u-1',
              fullName: 'Bob Coordinator',
              email: 'bob@fieldtracks.org',
              phoneNumber: '+15550101',
              role: 'coordinator',
              accountStatus: 'active',
              createdAt: '2026-12-01T00:00:00.000Z'
            }
          ],
          pagination: { total: 1, page: 1, limit: 15, totalPages: 1 }
        }
      }
    });

    renderWithAuth(
      <Routes>
        <Route path="/admin/users" element={<AdminUsersPage />} />
      </Routes>,
      {
        isAuthenticated: true,
        user: { id: 'a1', email: 'admin@test.com', role: 'admin', accountStatus: 'active' },
        initialEntries: ['/admin/users']
      }
    );

    await waitFor(() => {
      expect(screen.getByText('Bob Coordinator')).toBeInTheDocument();
    });
    expect(screen.getByText('bob@fieldtracks.org')).toBeInTheDocument();

    adminAPI.getRegistrations.mockResolvedValue({
      data: {
        data: {
          users: [
            {
              id: 'p-1',
              fullName: 'Pending Worker',
              email: 'pending@fieldtracks.org',
              role: 'field_worker',
              accountStatus: 'pending',
              createdAt: '2026-12-05T00:00:00.000Z'
            }
          ]
        }
      }
    });
    adminAPI.approveRegistration.mockResolvedValue({ data: { success: true } });

    renderWithAuth(
      <Routes>
        <Route path="/admin/registrations" element={<AdminRegistrationsPage />} />
      </Routes>,
      {
        isAuthenticated: true,
        user: { id: 'a1', email: 'admin@test.com', role: 'admin', accountStatus: 'active' },
        initialEntries: ['/admin/registrations']
      }
    );

    await waitFor(() => {
      expect(screen.getByText('Pending Worker')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /^Approve$/i }));
    await waitFor(() => {
      expect(adminAPI.approveRegistration).toHaveBeenCalledWith('p-1');
    });
  });

  it('supports deleting a non-self user from AdminUsersPage with confirmation modal', async () => {
    adminAPI.getDashboardStats.mockResolvedValue({ data: { data: { users: { pending: 0 } } } });
    adminAPI.getUsers.mockResolvedValue({
      data: {
        data: {
          users: [
            {
              id: 'a1',
              fullName: 'Alice Admin',
              email: 'admin@test.com',
              role: 'admin',
              accountStatus: 'active',
              createdAt: '2026-12-01T00:00:00.000Z'
            },
            {
              id: 'u-2',
              fullName: 'Sam Worker',
              email: 'sam@fieldtracks.org',
              role: 'field_worker',
              accountStatus: 'suspended',
              createdAt: '2026-12-02T00:00:00.000Z'
            }
          ],
          pagination: { total: 2, page: 1, limit: 15, totalPages: 1 }
        }
      }
    });
    adminAPI.deleteUser.mockResolvedValue({ data: { success: true } });

    renderWithAuth(
      <Routes>
        <Route path="/admin/users" element={<AdminUsersPage />} />
      </Routes>,
      {
        isAuthenticated: true,
        user: { id: 'a1', email: 'admin@test.com', role: 'admin', accountStatus: 'active' },
        initialEntries: ['/admin/users']
      }
    );

    await waitFor(() => {
      expect(screen.getByText('Sam Worker')).toBeInTheDocument();
    });

    // Only one Delete button should exist (hidden for current signed-in admin 'a1')
    const deleteButtons = screen.getAllByRole('button', { name: /Delete/i });
    expect(deleteButtons).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Activate/i })).toBeInTheDocument();

    fireEvent.click(deleteButtons[0]);

    expect(screen.getByText('Delete User Account')).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Enter reason for audit log/i), {
      target: { value: 'Unused test user' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Delete User/i }));

    await waitFor(() => {
      expect(adminAPI.deleteUser).toHaveBeenCalledWith('u-2', { reason: 'Unused test user' });
    });
  });
});
