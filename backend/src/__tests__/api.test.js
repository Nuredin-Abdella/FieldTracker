const request = require("supertest");
const { v4: uuidv4 } = require("uuid");
const pool = require("../config/database");

describe("API Integration Tests (Live PostgreSQL)", () => {
  let app;
  const suffix = Date.now();
  const workerEmail = `worker_${suffix}@example.com`;
  const coordEmail = `coord_${suffix}@example.com`;
  const createdUserIds = [];
  const createdReportIds = [];

  beforeAll(() => {
    app = require("../index");
  });

  afterAll(async () => {
    try {
      if (createdReportIds.length > 0) {
        await pool.query("DELETE FROM processed_operations WHERE report_id = ANY($1::uuid[])", [createdReportIds]);
        await pool.query("DELETE FROM activity_logs WHERE report_id = ANY($1::uuid[])", [createdReportIds]);
        await pool.query("DELETE FROM sync_metadata WHERE report_id = ANY($1::uuid[])", [createdReportIds]);
        await pool.query("DELETE FROM reports WHERE id = ANY($1::uuid[])", [createdReportIds]);
      }
      if (createdUserIds.length > 0) {
        await pool.query("DELETE FROM processed_operations WHERE user_id = ANY($1::uuid[])", [createdUserIds]);
        await pool.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [createdUserIds]);
      }
    } catch (err) {
      console.error("Test cleanup warning:", err.message);
    }
  });

  describe("Health Check", () => {
    it("should return ok status", async () => {
      const response = await request(app).get("/health");
      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ok");
    });
  });

  describe("Authentication", () => {
    it("should register a field worker as pending without token, and allow admin approval + coordinator creation", async () => {
      const workerRes = await request(app)
        .post("/api/v1/auth/register")
        .send({
          email: workerEmail,
          password: "TestPassword123",
          firstName: "Field",
          lastName: "Worker",
          role: "field_worker"
        });

      expect(workerRes.status).toBe(201);
      expect(workerRes.body.success).toBe(true);
      expect(workerRes.body.data.user.email).toBe(workerEmail);
      expect(workerRes.body.data.user.accountStatus).toBe("pending");
      expect(workerRes.body.data.accessToken).toBeUndefined();
      createdUserIds.push(workerRes.body.data.user.id);

      // Public registration cannot create coordinator
      const blockedCoord = await request(app)
        .post("/api/v1/auth/register")
        .send({
          email: coordEmail,
          password: "TestPassword123",
          firstName: "Main",
          lastName: "Coordinator",
          role: "coordinator"
        });
      expect(blockedCoord.status).toBe(403);

      // Approve field worker and create coordinator in DB for live workflow tests
      await pool.query(
        "UPDATE users SET account_status = 'active', is_active = true WHERE id = $1",
        [workerRes.body.data.user.id]
      );

      const UserRepository = require("../repositories/UserRepository");
      const coordUser = await UserRepository.create({
        email: coordEmail,
        password: "TestPassword123",
        firstName: "Main",
        lastName: "Coordinator",
        role: "coordinator",
        accountStatus: "active",
        isActive: true
      });
      createdUserIds.push(coordUser.id);
    });

    it("should return 400 for invalid email", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send({
          email: "invalid-email",
          password: "TestPassword123",
          firstName: "Test",
          lastName: "User"
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should login with valid credentials", async () => {
      const response = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: workerEmail,
          password: "TestPassword123"
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.accessToken).toBeDefined();
    });
  });

  describe("Reports, Workflow & Sync Idempotency", () => {
    let workerToken;
    let coordToken;
    let reportId;

    beforeAll(async () => {
      const workerLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: workerEmail, password: "TestPassword123" });
      workerToken = workerLogin.body.data.accessToken;

      const coordLogin = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: coordEmail, password: "TestPassword123" });
      coordToken = coordLogin.body.data.accessToken;
    });

    it("should create a draft report online and persist it", async () => {
      const response = await request(app)
        .post("/api/v1/reports")
        .set("Authorization", `Bearer ${workerToken}`)
        .send({
          title: "Broken water pump at Station 7",
          description: "Main water pump stopped pumping water this morning.",
          priority: "high",
          category: "broken_water_point",
          status: "draft",
          location: {
            lat: 40.7128,
            lng: -74.006,
            address: "123 Main St"
          }
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe("draft");
      reportId = response.body.data.id;
      createdReportIds.push(reportId);
    });

    it("should list, read, and update report", async () => {
      const listRes = await request(app)
        .get("/api/v1/reports")
        .set("Authorization", `Bearer ${workerToken}`);
      expect(listRes.status).toBe(200);
      expect(Array.isArray(listRes.body.data.reports)).toBe(true);

      const getRes = await request(app)
        .get(`/api/v1/reports/${reportId}`)
        .set("Authorization", `Bearer ${workerToken}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.title).toBe("Broken water pump at Station 7");

      const updateRes = await request(app)
        .put(`/api/v1/reports/${reportId}`)
        .set("Authorization", `Bearer ${workerToken}`)
        .send({ title: "Updated water pump issue at Station 7" });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.title).toBe("Updated water pump issue at Station 7");
    });

    it("should execute full workflow and reject invalid/unauthorized transitions", async () => {
      // Field worker submits draft -> submitted
      const submitRes = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${workerToken}`)
        .send({ status: "submitted" });
      expect(submitRes.status).toBe(200);
      expect(submitRes.body.data.status).toBe("submitted");

      // Field worker blocked from assigning
      const forbiddenRes = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${workerToken}`)
        .send({ status: "assigned" });
      expect(forbiddenRes.status).toBe(403);

      // Coordinator invalid jump submitted -> resolved
      const conflictRes = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "resolved" });
      expect(conflictRes.status).toBe(409);

      // Coordinator: submitted -> assigned -> in_progress -> resolved -> in_progress (reopen)
      const assignRes = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "assigned", notes: "Assigned to pump crew" });
      expect(assignRes.status).toBe(200);
      expect(assignRes.body.data.status).toBe("assigned");

      const progRes = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "in_progress" });
      expect(progRes.status).toBe(200);

      const resolveRes = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "resolved", notes: "Replaced broken valve" });
      expect(resolveRes.status).toBe(200);
      expect(resolveRes.body.data.status).toBe("resolved");

      // Reopen without reason fails (400)
      const reopenNoReason = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "in_progress" });
      expect(reopenNoReason.status).toBe(400);

      // Reopen with reason succeeds and preserves previous resolution notes
      const reopenRes = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "in_progress", notes: "Leak reappeared" });
      expect(reopenRes.status).toBe(200);
      expect(reopenRes.body.data.status).toBe("in_progress");
      expect(reopenRes.body.data.resolutionNotes).toContain("Replaced broken valve");
      expect(reopenRes.body.data.resolutionNotes).toContain("Leak reappeared");

      // Activity log contains full history
      const activityRes = await request(app)
        .get(`/api/v1/reports/${reportId}/activity`)
        .set("Authorization", `Bearer ${coordToken}`);
      expect(activityRes.status).toBe(200);
      expect(activityRes.body.data.length).toBeGreaterThanOrEqual(5);
    });

    it("should sync offline report idempotently without duplicating records and detect conflicts", async () => {
      const offlineReportId = uuidv4();
      const opId = uuidv4();
      const idempotencyKey = `${offlineReportId}_create_${opId}`;
      createdReportIds.push(offlineReportId);

      const syncPayload = {
        deviceId: "test-device",
        operations: [
          {
            id: opId,
            reportId: offlineReportId,
            operationType: "create",
            idempotencyKey,
            reportData: {
              title: "Offline reported safety hazard",
              description: "Damaged power pole leaning over access road.",
              category: "safety_concern",
              priority: "critical",
              status: "submitted",
              createdNetworkStatus: "offline",
              location: { lat: 9.03, lng: 38.74, address: "Access Road 2" }
            }
          }
        ]
      };

      const firstSync = await request(app)
        .post("/api/v1/sync")
        .set("Authorization", `Bearer ${workerToken}`)
        .send(syncPayload);
      expect(firstSync.status).toBe(200);
      expect(firstSync.body.data.successCount).toBe(1);

      // Retry exact same operation (idempotent)
      const retrySync = await request(app)
        .post("/api/v1/sync")
        .set("Authorization", `Bearer ${workerToken}`)
        .send(syncPayload);
      expect(retrySync.status).toBe(200);
      expect(retrySync.body.data.successCount).toBe(1);
      expect(retrySync.body.data.results[0].idempotent).toBe(true);

      // Verify only 1 report exists in PostgreSQL
      const dbCount = await pool.query("SELECT COUNT(*)::int AS count FROM reports WHERE id = $1", [offlineReportId]);
      expect(dbCount.rows[0].count).toBe(1);

      // Coordinator rejects offline report (requires reason)
      const rejectNoReason = await request(app)
        .put(`/api/v1/reports/${offlineReportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "rejected" });
      expect(rejectNoReason.status).toBe(400);

      const rejectRes = await request(app)
        .put(`/api/v1/reports/${offlineReportId}/status`)
        .set("Authorization", `Bearer ${coordToken}`)
        .send({ status: "rejected", notes: "Duplicate of existing utility ticket" });
      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.data.status).toBe("rejected");

      // Stale offline update triggers conflict (server version is now 2, client thinks 1)
      const conflictSync = await request(app)
        .post("/api/v1/sync")
        .set("Authorization", `Bearer ${workerToken}`)
        .send({
          deviceId: "test-device",
          operations: [
            {
              id: uuidv4(),
              reportId: offlineReportId,
              operationType: "update",
              serverVersionNumber: 1,
              idempotencyKey: `${offlineReportId}_update_${Date.now()}`,
              reportData: { title: "Stale offline edit title" }
            }
          ]
        });
      expect(conflictSync.status).toBe(200);
      expect(conflictSync.body.data.conflictCount).toBe(1);
      expect(conflictSync.body.data.results[0].status).toBe("conflict");
    });
  });

  describe("Error Handling", () => {
    it("should return 401 for missing auth", async () => {
      const response = await request(app).get("/api/v1/reports");
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("UNAUTHORIZED");
    });

    it("should return 404 for nonexistent endpoint", async () => {
      const response = await request(app).get("/api/v1/nonexistent");
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
});
