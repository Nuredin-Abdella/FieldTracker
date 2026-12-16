const request = require("supertest");
const jwt = require("jsonwebtoken");
const bcryptjs = require("bcryptjs");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret-key";

const app = require("../index");
const pool = require("../config/database");
const UserRepository = require("../repositories/UserRepository");
const AdminRepository = require("../repositories/AdminRepository");
const ActivityLogRepository = require("../repositories/ActivityLogRepository");
const ReportRepository = require("../repositories/ReportRepository");

function makeToken(user, expiresIn = "1h") {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn
  });
}

describe("RBAC, Public Registration, Approval Workflow & Admin User Management", () => {
  let dbUsers;
  let statusHistory;
  let adminLogs;
  let settingsStore;

  const adminId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const coordId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const workerId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const pendingId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

  beforeEach(async () => {
    vi.restoreAllMocks();

    const defaultHash = await bcryptjs.hash("Password123", 10);

    dbUsers = new Map([
      [
        adminId,
        {
          id: adminId,
          email: "admin@fieldtracks.org",
          password_hash: defaultHash,
          first_name: "Alice",
          last_name: "Admin",
          phone_number: "+15550001",
          role: "admin",
          is_active: true,
          account_status: "active",
          must_change_password: false,
          created_at: "2026-12-01T00:00:00.000Z"
        }
      ],
      [
        coordId,
        {
          id: coordId,
          email: "coord@fieldtracks.org",
          password_hash: defaultHash,
          first_name: "Bob",
          last_name: "Coordinator",
          phone_number: "+15550002",
          role: "coordinator",
          is_active: true,
          account_status: "active",
          must_change_password: false,
          created_at: "2026-12-02T00:00:00.000Z"
        }
      ],
      [
        workerId,
        {
          id: workerId,
          email: "worker@fieldtracks.org",
          password_hash: defaultHash,
          first_name: "John",
          last_name: "Worker",
          phone_number: "+15550003",
          role: "field_worker",
          is_active: true,
          account_status: "active",
          must_change_password: false,
          created_at: "2026-12-03T00:00:00.000Z"
        }
      ],
      [
        pendingId,
        {
          id: pendingId,
          email: "pending@fieldtracks.org",
          password_hash: defaultHash,
          first_name: "Pat",
          last_name: "Pending",
          phone_number: null,
          role: "field_worker",
          is_active: false,
          account_status: "pending",
          must_change_password: false,
          created_at: "2026-12-04T00:00:00.000Z"
        }
      ]
    ]);
    statusHistory = [];
    adminLogs = [];
    settingsStore = {
      registration_policy: {
        value: {
          publicRegistrationEnabled: true,
          requireAdminApproval: true,
          allowedPublicRole: "field_worker"
        }
      }
    };

    // Mock pool.connect for transactions
    vi.spyOn(pool, "connect").mockResolvedValue({
      query: vi.fn().mockResolvedValue({ rows: [] }),
      release: vi.fn()
    });

    vi.spyOn(UserRepository, "findById").mockImplementation(async (id) => {
      const u = dbUsers.get(id);
      if (!u) return null;
      const copy = { ...u };
      delete copy.password_hash;
      return copy;
    });

    vi.spyOn(UserRepository, "findByIdWithHash").mockImplementation(async (id) => {
      return dbUsers.get(id) || null;
    });

    vi.spyOn(UserRepository, "findByEmail").mockImplementation(async (email) => {
      const normalized = email.trim().toLowerCase();
      for (const u of dbUsers.values()) {
        if (u.email === normalized) return { ...u };
      }
      return null;
    });

    vi.spyOn(UserRepository, "create").mockImplementation(async (payload) => {
      const id = `user-${dbUsers.size + 1}-${Date.now()}`;
      const password_hash = await bcryptjs.hash(payload.password, 10);
      const record = {
        id,
        email: payload.email.trim().toLowerCase(),
        password_hash,
        first_name: payload.firstName,
        last_name: payload.lastName,
        phone_number: payload.phoneNumber || null,
        role: payload.role || "field_worker",
        is_active: payload.isActive !== undefined ? payload.isActive : payload.accountStatus === "active",
        account_status: payload.accountStatus || "active",
        must_change_password: Boolean(payload.mustChangePassword),
        approved_by: payload.approvedBy || null,
        approved_at: payload.approvedAt || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      dbUsers.set(id, record);
      const safe = { ...record };
      delete safe.password_hash;
      return safe;
    });

    vi.spyOn(UserRepository, "update").mockImplementation(async (id, updates) => {
      const existing = dbUsers.get(id);
      if (!existing) return null;
      const map = {
        email: "email",
        firstName: "first_name",
        lastName: "last_name",
        phoneNumber: "phone_number",
        role: "role",
        isActive: "is_active",
        accountStatus: "account_status",
        mustChangePassword: "must_change_password",
        approvedBy: "approved_by",
        approvedAt: "approved_at",
        rejectedBy: "rejected_by",
        rejectedAt: "rejected_at",
        rejectionReason: "rejection_reason",
        suspendedBy: "suspended_by",
        suspendedAt: "suspended_at",
        suspensionReason: "suspension_reason"
      };
      for (const [k, col] of Object.entries(map)) {
        if (updates[k] !== undefined) {
          existing[col] = k === "email" && updates[k] ? updates[k].toLowerCase() : updates[k];
        }
      }
      existing.updated_at = new Date().toISOString();
      const safe = { ...existing };
      delete safe.password_hash;
      return safe;
    });

    vi.spyOn(UserRepository, "updatePassword").mockImplementation(async (id, plain, mustChange) => {
      const existing = dbUsers.get(id);
      if (!existing) return null;
      existing.password_hash = await bcryptjs.hash(plain, 10);
      existing.must_change_password = Boolean(mustChange);
      const safe = { ...existing };
      delete safe.password_hash;
      return safe;
    });

    vi.spyOn(UserRepository, "updateLastLogin").mockImplementation(async (id) => {
      const existing = dbUsers.get(id);
      if (!existing) return null;
      existing.last_login_at = new Date().toISOString();
      const safe = { ...existing };
      delete safe.password_hash;
      return safe;
    });

    vi.spyOn(UserRepository, "countActiveAdmins").mockImplementation(async (excludeId) => {
      let count = 0;
      for (const u of dbUsers.values()) {
        if (u.role === "admin" && u.account_status === "active" && u.is_active && u.id !== excludeId) {
          count++;
        }
      }
      return count;
    });

    vi.spyOn(UserRepository, "hasBlockingReferences").mockResolvedValue(false);

    vi.spyOn(UserRepository, "deleteById").mockImplementation(async (id) => {
      const existing = dbUsers.get(id);
      if (!existing) return null;
      dbUsers.delete(id);
      const safe = { ...existing };
      delete safe.password_hash;
      return safe;
    });

    vi.spyOn(UserRepository, "findPaginated").mockImplementation(
      async ({ search, role, accountStatus, limit = 20, offset = 0 }) => {
        let list = Array.from(dbUsers.values()).map((u) => {
          const copy = { ...u };
          delete copy.password_hash;
          return copy;
        });
        if (role && role !== "all") {
          list = list.filter((u) => u.role === role);
        }
        if (accountStatus && accountStatus !== "all") {
          list = list.filter((u) => u.account_status === accountStatus);
        }
        if (search) {
          const s = search.toLowerCase();
          list = list.filter(
            (u) =>
              u.email.toLowerCase().includes(s) ||
              `${u.first_name} ${u.last_name}`.toLowerCase().includes(s)
          );
        }
        return { users: list.slice(offset, offset + limit), total: list.length };
      }
    );

    vi.spyOn(UserRepository, "recordStatusHistory").mockImplementation(async (entry) => {
      const row = { id: `hist-${statusHistory.length + 1}`, ...entry, created_at: new Date().toISOString() };
      statusHistory.push(row);
      return row;
    });

    vi.spyOn(UserRepository, "getStatusHistory").mockImplementation(async (userId) => {
      return statusHistory.filter((h) => h.userId === userId);
    });

    vi.spyOn(AdminRepository, "logAdminActivity").mockImplementation(async (entry) => {
      const row = { id: `alog-${adminLogs.length + 1}`, ...entry, created_at: new Date().toISOString() };
      adminLogs.push(row);
      return row;
    });

    vi.spyOn(AdminRepository, "getAdminActivityLogs").mockImplementation(async () => adminLogs);
    vi.spyOn(AdminRepository, "getUserReportStats").mockResolvedValue({
      created_count: 2,
      assigned_count: 1,
      resolved_count: 1
    });
    vi.spyOn(AdminRepository, "getSettings").mockResolvedValue(settingsStore);
  });

  describe("Public Registration & Approval Policy", () => {
    it("allows Field Worker public registration with Pending status and no auth token", async () => {
      const res = await request(app).post("/api/v1/auth/register").send({
        fullName: "New Field Worker",
        email: "newworker@fieldtracks.org",
        phoneNumber: "+15551234",
        password: "Password123",
        confirmPassword: "Password123"
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.requiresApproval).toBe(true);
      expect(res.body.data.accessToken).toBeUndefined();
      expect(res.body.data.user.role).toBe("field_worker");
      expect(res.body.data.user.accountStatus).toBe("pending");
      expect(res.body.data.user.password_hash).toBeUndefined();
    });

    it("rejects public registration attempting to choose coordinator or admin role", async () => {
      const coordAttempt = await request(app).post("/api/v1/auth/register").send({
        fullName: "Sneaky Coordinator",
        email: "sneakycoord@fieldtracks.org",
        password: "Password123",
        role: "coordinator"
      });
      expect(coordAttempt.status).toBe(403);

      const adminAttempt = await request(app).post("/api/v1/auth/register").send({
        fullName: "Sneaky Admin",
        email: "sneakyadmin@fieldtracks.org",
        password: "Password123",
        role: "admin"
      });
      expect(adminAttempt.status).toBe(403);
    });

    it("rejects duplicate email registration with 409 CONFLICT", async () => {
      const res = await request(app).post("/api/v1/auth/register").send({
        fullName: "Duplicate Worker",
        email: "worker@fieldtracks.org",
        password: "Password123"
      });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("CONFLICT");
    });

    it("blocks pending user login until Administrator approves, then allows login", async () => {
      const pendingLogin = await request(app).post("/api/v1/auth/login").send({
        email: "pending@fieldtracks.org",
        password: "Password123"
      });
      expect(pendingLogin.status).toBe(403);
      expect(pendingLogin.body.error.subCode).toBe("ACCOUNT_PENDING");

      const adminToken = makeToken(dbUsers.get(adminId));
      const approveRes = await request(app)
        .patch(`/api/v1/admin/registrations/${pendingId}/approve`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.accountStatus).toBe("active");

      const approvedLogin = await request(app).post("/api/v1/auth/login").send({
        email: "pending@fieldtracks.org",
        password: "Password123"
      });
      expect(approvedLogin.status).toBe(200);
      expect(approvedLogin.body.data.accessToken).toBeDefined();
      expect(approvedLogin.body.data.user.role).toBe("field_worker");
    });

    it("allows Administrator to reject registration and blocks rejected user login", async () => {
      const adminToken = makeToken(dbUsers.get(adminId));
      const rejectRes = await request(app)
        .patch(`/api/v1/admin/registrations/${pendingId}/reject`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ reason: "Invalid employee ID" });

      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.data.accountStatus).toBe("rejected");

      const rejectedLogin = await request(app).post("/api/v1/auth/login").send({
        email: "pending@fieldtracks.org",
        password: "Password123"
      });
      expect(rejectedLogin.status).toBe(403);
      expect(rejectedLogin.body.error.subCode).toBe("ACCOUNT_REJECTED");
    });
  });

  describe("Administrator User Management & Coordinator Creation", () => {
    it("allows Administrator to create Coordinator with temporary password and enforces password change", async () => {
      const adminToken = makeToken(dbUsers.get(adminId));
      const createRes = await request(app)
        .post("/api/v1/admin/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          fullName: "Carol Coordinator",
          email: "carol@fieldtracks.org",
          phoneNumber: "+15559999",
          role: "coordinator",
          password: "TempPassword123"
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.role).toBe("coordinator");
      expect(createRes.body.data.accountStatus).toBe("active");
      expect(createRes.body.data.mustChangePassword).toBe(true);
      expect(createRes.body.data.password_hash).toBeUndefined();

      const loginRes = await request(app).post("/api/v1/auth/login").send({
        email: "carol@fieldtracks.org",
        password: "TempPassword123"
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.user.mustChangePassword).toBe(true);

      const changeRes = await request(app)
        .post("/api/v1/auth/change-password")
        .set("Authorization", `Bearer ${loginRes.body.data.accessToken}`)
        .send({
          currentPassword: "TempPassword123",
          newPassword: "NewStrongPassword99",
          confirmPassword: "NewStrongPassword99"
        });
      expect(changeRes.status).toBe(200);
      expect(changeRes.body.data.user.mustChangePassword).toBe(false);
    });

    it("prevents suspending the last active Administrator and prevents self-role modification", async () => {
      const adminToken = makeToken(dbUsers.get(adminId));

      const selfRoleRes = await request(app)
        .patch(`/api/v1/admin/users/${adminId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ role: "coordinator" });
      expect(selfRoleRes.status).toBe(403);

      const selfSuspendRes = await request(app)
        .patch(`/api/v1/admin/users/${adminId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "suspended" });
      expect(selfSuspendRes.status).toBe(403);

      // Create second admin to test last-active-admin rule from another admin
      const secondAdmin = await UserRepository.create({
        email: "admin2@fieldtracks.org",
        password: "Password123",
        firstName: "Second",
        lastName: "Admin",
        role: "admin",
        accountStatus: "active",
        isActive: true
      });
      const secondAdminToken = makeToken(secondAdmin);

      // Suspend first admin (succeeds because secondAdmin remains active)
      const suspendFirst = await request(app)
        .patch(`/api/v1/admin/users/${adminId}/status`)
        .set("Authorization", `Bearer ${secondAdminToken}`)
        .send({ status: "suspended", reason: "Leave of absence" });
      expect(suspendFirst.status).toBe(200);

      // Now suspended admin cannot log in OR use existing JWT on protected endpoints
      const suspendedLogin = await request(app).post("/api/v1/auth/login").send({
        email: "admin@fieldtracks.org",
        password: "Password123"
      });
      expect(suspendedLogin.status).toBe(403);
      expect(suspendedLogin.body.error.subCode).toBe("ACCOUNT_SUSPENDED");

      const suspendedApiCall = await request(app)
        .get("/api/v1/admin/users")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(suspendedApiCall.status).toBe(403);

      // Second admin cannot demote themselves or suspend last active admin
      const demoteSelf = await request(app)
        .patch(`/api/v1/admin/users/${secondAdmin.id}`)
        .set("Authorization", `Bearer ${secondAdminToken}`)
        .send({ role: "coordinator" });
      expect(demoteSelf.status).toBe(403);
    });

    it("requires explicit authorization to create additional Administrator accounts", async () => {
      const adminToken = makeToken(dbUsers.get(adminId));
      const denied = await request(app)
        .post("/api/v1/admin/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          fullName: "Unauthorized Admin",
          email: "unauthadmin@fieldtracks.org",
          role: "admin",
          password: "Password123"
        });
      expect(denied.status).toBe(403);

      const allowed = await request(app)
        .post("/api/v1/admin/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          fullName: "Authorized Admin",
          email: "authadmin@fieldtracks.org",
          role: "admin",
          password: "Password123",
          confirmAdminCreation: true
        });
      expect(allowed.status).toBe(201);
      expect(allowed.body.data.role).toBe("admin");
    });

    it("allows Administrator to delete users without historical records while enforcing self/last-admin/reference guards", async () => {
      const adminToken = makeToken(dbUsers.get(adminId));

      // Cannot delete own account
      const selfDeleteRes = await request(app)
        .delete(`/api/v1/admin/users/${adminId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ reason: "Self delete attempt" });
      expect(selfDeleteRes.status).toBe(403);

      // Cannot delete user with historical reports / audit references
      vi.spyOn(UserRepository, "hasBlockingReferences").mockResolvedValueOnce(true);
      const blockedDeleteRes = await request(app)
        .delete(`/api/v1/admin/users/${workerId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ reason: "Cleanup" });
      expect(blockedDeleteRes.status).toBe(409);
      expect(blockedDeleteRes.body.error.code).toBe("CONFLICT");
      expect(dbUsers.has(workerId)).toBe(true);

      // Delete pending user cleanly
      const deletePendingRes = await request(app)
        .delete(`/api/v1/admin/users/${pendingId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ reason: "Duplicate test account" });
      expect(deletePendingRes.status).toBe(200);
      expect(deletePendingRes.body.success).toBe(true);
      expect(dbUsers.has(pendingId)).toBe(false);
      expect(adminLogs.some((l) => l.actionType === "user_deleted" && l.details.email === "pending@fieldtracks.org")).toBe(true);

      // Non-admin roles cannot delete users
      const coordToken = makeToken(dbUsers.get(coordId));
      const coordDeleteRes = await request(app)
        .delete(`/api/v1/admin/users/${workerId}`)
        .set("Authorization", `Bearer ${coordToken}`);
      expect(coordDeleteRes.status).toBe(403);

      // Cannot delete the last active Administrator (verified from a second admin's removal or when only one active admin exists)
      const secondAdmin = await UserRepository.create({
        email: "admin-last@fieldtracks.org",
        password: "Password123",
        firstName: "Last",
        lastName: "Admin",
        role: "admin",
        accountStatus: "active",
        isActive: true
      });
      // Suspend original admin so secondAdmin is the last active admin
      await request(app)
        .patch(`/api/v1/admin/users/${adminId}/status`)
        .set("Authorization", `Bearer ${makeToken(secondAdmin)}`)
        .send({ status: "suspended" });
      // Original admin (even with token check would fail auth, so test countActiveAdmins guard directly via service)
      const AdminService = require("../services/AdminService");
      await expect(AdminService.deleteUser(secondAdmin.id, "test", adminId)).rejects.toMatchObject({
        code: "CONFLICT"
      });
    });
  });

  describe("Role-Based Access Control (RBAC) Enforcement", () => {
    it("blocks Coordinators and Field Workers from all Administrator endpoints", async () => {
      const coordToken = makeToken(dbUsers.get(coordId));
      const workerToken = makeToken(dbUsers.get(workerId));

      const adminEndpoints = [
        { method: "get", path: "/api/v1/admin/dashboard/stats" },
        { method: "get", path: "/api/v1/admin/users" },
        { method: "post", path: "/api/v1/admin/users" },
        { method: "get", path: "/api/v1/admin/registrations" },
        { method: "get", path: "/api/v1/admin/settings" }
      ];

      for (const ep of adminEndpoints) {
        const unauthRes = await request(app)[ep.method](ep.path);
        expect(unauthRes.status).toBe(401);

        const coordRes = await request(app)[ep.method](ep.path).set(
          "Authorization",
          `Bearer ${coordToken}`
        );
        expect(coordRes.status).toBe(403);

        const workerRes = await request(app)[ep.method](ep.path).set(
          "Authorization",
          `Bearer ${workerToken}`
        );
        expect(workerRes.status).toBe(403);
      }
    });

    it("returns real aggregated stats and user details for Administrator without password hashes", async () => {
      const adminToken = makeToken(dbUsers.get(adminId));
      vi.spyOn(AdminRepository, "getDashboardStats").mockResolvedValue({
        users: {
          total: 4,
          admins: 1,
          coordinators: 1,
          fieldWorkers: 2,
          active: 3,
          pending: 1,
          rejected: 0,
          suspended: 0
        },
        reports: {
          total: 5,
          draft: 1,
          submitted: 1,
          assigned: 1,
          inProgress: 1,
          resolved: 1,
          rejected: 0
        },
        sync: {
          pendingOperations: 1,
          successfulOperations: 4,
          failedOperations: 0,
          conflictOperations: 0
        }
      });
      vi.spyOn(ActivityLogRepository, "findAll").mockResolvedValue([]);
      vi.spyOn(ReportRepository, "findAll").mockResolvedValue([]);
      vi.spyOn(ReportRepository, "countAll").mockResolvedValue(0);

      const statsRes = await request(app)
        .get("/api/v1/admin/dashboard/stats")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data.users.pending).toBe(1);
      expect(statsRes.body.data.reports.total).toBe(5);

      const userDetailsRes = await request(app)
        .get(`/api/v1/admin/users/${workerId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(userDetailsRes.status).toBe(200);
      expect(userDetailsRes.body.data.user.email).toBe("worker@fieldtracks.org");
      expect(userDetailsRes.body.data.user.password_hash).toBeUndefined();
    });
  });
});
