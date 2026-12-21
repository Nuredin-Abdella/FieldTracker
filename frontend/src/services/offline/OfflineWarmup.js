import { adminAPI, authAPI, reportAPI } from '../api';

const warmedSessions = new Set();

export function warmupOfflineData(user) {
  if (!user?.id) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const sessionKey = `${user.id}:${user.role || 'field_worker'}`;
  if (warmedSessions.has(sessionKey)) return;
  warmedSessions.add(sessionKey);

  const run = async () => {
    const tasks = [reportAPI.getReports({ limit: 100 })];

    if (user.role === 'admin') {
      tasks.push(
        adminAPI.getDashboardStats(),
        adminAPI.getRecentUsers({ limit: 6 }),
        adminAPI.getRegistrations({ status: 'pending', limit: 5 }),
        adminAPI.getRegistrations({ status: 'pending', limit: 50 }),
        adminAPI.getReports({ limit: 6, offset: 0 }),
        adminAPI.getReports({ status: 'all', category: 'all', priority: 'all', limit: 20, offset: 0 }),
        adminAPI.getRecentActivity({ limit: 8 }),
        adminAPI.getActivity({ limit: 60 }),
        adminAPI.getUsers({
          role: 'all',
          accountStatus: 'all',
          sortBy: 'created_at',
          sortOrder: 'desc',
          page: 1,
          limit: 15,
        }),
        adminAPI.getSyncMonitoring({ status: 'all', limit: 50 }),
        adminAPI.getSettings()
      );
    } else {
      tasks.push(reportAPI.getAllActivity({ limit: 50 }));
      if (user.role === 'coordinator') {
        tasks.push(authAPI.getUsers());
      }
    }

    await Promise.allSettled(tasks);
  };

  setTimeout(() => {
    run().catch(() => {});
  }, 400);
}
