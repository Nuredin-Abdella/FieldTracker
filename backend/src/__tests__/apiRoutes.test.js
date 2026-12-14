const request = require("supertest");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret-key";

const app = require("../index");
const ReportRepository = require("../repositories/ReportRepository");
const ActivityLogRepository = require("../repositories/ActivityLogRepository");
const SyncMetadataRepository = require("../repositories/SyncMetadataRepository");
const ProcessedOperationRepository = require("../repositories/ProcessedOperationRepository");
const UserRepository = require("../repositories/UserRepository");

function makeToken(payload, expiresIn = "1h") {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
}

describe("HTTP API Routes, Security & Error Handling", () => {
  const workerToken = makeToken({
    id: "11111111-1111-4111-8111-111111111111",
    email: "worker@example.com",
    role: "field_worker"
  });
  const coordinatorToken = makeToken({
    id: "22222222-2222-4222-8222-222222222222",
    email: "coord@example.com",
    role: "coordinator"
  });

  const usersById = {
    "11111111-1111-4111-8111-111111111111": {
      id: "11111111-1111-4111-8111-111111111111",
      email: "worker@example.com",
      role: "field_worker",
      account_status: "active",
      is_active: true,
      must_change_password: false
    },
    "22222222-2222-4222-8222-222222222222": {
      id: "22222222-2222-4222-8222-222222222222",
      email: "coord@example.com",
      role: "coordinator",
      account_status: "active",
      is_active: true,
      must_change_password: false
    }
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(UserRepository, "findById").mockImplementation(async (id) => usersById[id] || null);
  });

  it("rejects expired JWT tokens with 401 UNAUTHORIZED", async () => {
    const expiredToken = jwt.sign(
      { id: "11111111-1111-4111-8111-111111111111", role: "field_worker" },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .get("/api/v1/reports")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("blocks field workers from coordinator user directory endpoint", async () => {
    const res = await request(app)
      .get("/api/v1/auth/users")
      .set("Authorization", `Bearer ${workerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("allows coordinators to list users without password hashes", async () => {
    vi.spyOn(UserRepository, "findAll").mockResolvedValue([
      {
        id: "11111111-1111-4111-8111-111111111111",
        email: "worker@example.com",
        first_name: "Field",
        last_name: "Worker",
        role: "field_worker",
        is_active: true,
        created_at: "2026-12-01T00:00:00.000Z"
      }
    ]);

    const res = await request(app)
      .get("/api/v1/auth/users")
      .set("Authorization", `Bearer ${coordinatorToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].password_hash).toBeUndefined();
  });

  it("validates invalid report creation input with 400", async () => {
    const res = await request(app)
      .post("/api/v1/reports")
      .set("Authorization", `Bearer ${workerToken}`)
      .send({
        title: "Too short",
        description: "Too short",
        category: "invalid_cat"
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("prevents field worker from accessing another user's report", async () => {
    vi.spyOn(ReportRepository, "findById").mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      title: "Other Worker Report Title",
      description: "Detailed description over twenty characters long.",
      category: "broken_water_point",
      status: "submitted",
      priority: "medium",
      creator_id: "99999999-9999-4999-8999-999999999999"
    });

    const res = await request(app)
      .get("/api/v1/reports/33333333-3333-4333-8333-333333333333")
      .set("Authorization", `Bearer ${workerToken}`);

    expect(res.status).toBe(403);
  });

  it("allows coordinator to transition status and rejects invalid transitions", async () => {
    vi.spyOn(ReportRepository, "findById").mockResolvedValue({
      id: "44444444-4444-4444-8444-444444444444",
      title: "Broken Pump Station",
      description: "Main water pump station is offline.",
      category: "broken_water_point",
      status: "submitted",
      priority: "high",
      creator_id: "11111111-1111-4111-8111-111111111111"
    });

    const invalidRes = await request(app)
      .put("/api/v1/reports/44444444-4444-4444-8444-444444444444/status")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({ status: "resolved" });

    expect(invalidRes.status).toBe(409);

    vi.spyOn(ReportRepository, "update").mockResolvedValue({
      id: "44444444-4444-4444-8444-444444444444",
      title: "Broken Pump Station",
      description: "Main water pump station is offline.",
      category: "broken_water_point",
      status: "assigned",
      priority: "high",
      creator_id: "11111111-1111-4111-8111-111111111111"
    });
    vi.spyOn(ActivityLogRepository, "create").mockResolvedValue({ id: "log-1" });

    const validRes = await request(app)
      .put("/api/v1/reports/44444444-4444-4444-8444-444444444444/status")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({ status: "assigned", notes: "Assigned to pump team" });

    expect(validRes.status).toBe(200);
    expect(validRes.body.data.status).toBe("assigned");
  });

  it("handles batch sync idempotently over HTTP", async () => {
    vi.spyOn(ProcessedOperationRepository, "findByIdempotencyKey").mockResolvedValueOnce(null);
    vi.spyOn(ProcessedOperationRepository, "findByOperationId").mockResolvedValueOnce(null);
    vi.spyOn(ReportRepository, "findById").mockResolvedValueOnce(null);
    vi.spyOn(ReportRepository, "create").mockResolvedValueOnce({
      id: "55555555-5555-4555-8555-555555555555",
      title: "Offline Created Safety Hazard",
      description: "Exposed electrical conduit near main gate.",
      category: "safety_concern",
      priority: "critical",
      status: "submitted",
      creator_id: "11111111-1111-4111-8111-111111111111",
      server_version_number: 1,
      local_version_number: 1
    });
    vi.spyOn(SyncMetadataRepository, "create").mockResolvedValueOnce({});
    vi.spyOn(ActivityLogRepository, "create").mockResolvedValueOnce({});
    vi.spyOn(ProcessedOperationRepository, "record").mockResolvedValueOnce({});

    const res = await request(app)
      .post("/api/v1/sync")
      .set("Authorization", `Bearer ${workerToken}`)
      .send({
        deviceId: "device-1",
        operations: [
          {
            id: "66666666-6666-4666-8666-666666666666",
            reportId: "55555555-5555-4555-8555-555555555555",
            operationType: "create",
            idempotencyKey: "55555555_create_1",
            reportData: {
              title: "Offline Created Safety Hazard",
              description: "Exposed electrical conduit near main gate.",
              category: "safety_concern",
              priority: "critical",
              status: "submitted"
            }
          }
        ]
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.successCount).toBe(1);
    expect(res.body.data.results[0].status).toBe("success");
  });
});
