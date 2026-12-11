const request = require("supertest");
const express = require("express");

describe("API Tests", () => {
  let app;

  beforeAll(() => {
    app = require("../index");
  });

  describe("Health Check", () => {
    it("should return ok status", async () => {
      const response = await request(app).get("/health");
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ok");
    });
  });

  describe("Authentication", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send({
          email: "test@example.com",
          password: "TestPassword123",
          firstName: "Test",
          lastName: "User",
          role: "field_worker"
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe("test@example.com");
      expect(response.body.data.accessToken).toBeDefined();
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
          email: "test@example.com",
          password: "TestPassword123"
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.accessToken).toBeDefined();
    });
  });

  describe("Reports", () => {
    let token;
    let reportId;

    beforeAll(async () => {
      const loginResponse = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "test@example.com",
          password: "TestPassword123"
        });

      token = loginResponse.body.data.accessToken;
    });

    it("should create a report", async () => {
      const response = await request(app)
        .post("/api/v1/reports")
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Test Report Title Here",
          description: "This is a comprehensive test report with enough details to be valid.",
          priority: "high",
          category: "infrastructure",
          location: {
            lat: 40.7128,
            lng: -74.0060,
            address: "123 Main St"
          }
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe("Test Report Title Here");
      reportId = response.body.data.id;
    });

    it("should list reports", async () => {
      const response = await request(app)
        .get("/api/v1/reports")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.reports)).toBe(true);
    });

    it("should get single report", async () => {
      const response = await request(app)
        .get(`/api/v1/reports/${reportId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe("Test Report Title Here");
    });

    it("should update report", async () => {
      const response = await request(app)
        .put(`/api/v1/reports/${reportId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Updated Report Title Here"
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe("Updated Report Title Here");
    });

    it("should change status", async () => {
      const response = await request(app)
        .put(`/api/v1/reports/${reportId}/status`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          status: "in_progress",
          notes: "Starting work on this"
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe("in_progress");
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
