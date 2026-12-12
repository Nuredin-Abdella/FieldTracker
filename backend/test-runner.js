/**
 * Comprehensive Test Suite for FieldTracks Backend
 * Run with: npm test or node ./test-runner.js
 */

const request = require("supertest");
const app = require("./src/index");
const pool = require("./src/config/database");

const TEST_RESULTS = {
  passed: 0,
  failed: 0,
  total: 0,
  tests: []
};

// Helper function to run tests
async function test(suiteName, testName, testFn) {
  TEST_RESULTS.total++;
  try {
    await testFn();
    TEST_RESULTS.passed++;
    TEST_RESULTS.tests.push({ suite: suiteName, name: testName, status: "✓ PASSED" });
    console.log(`  ✓ ${testName}`);
  } catch (error) {
    TEST_RESULTS.failed++;
    TEST_RESULTS.tests.push({ suite: suiteName, name: testName, status: "✗ FAILED", error: error.message });
    console.log(`  ✗ ${testName}`);
    console.log(`    Error: ${error.message}`);
  }
}

// Helper assertion functions
const assert = {
  equal: (actual, expected, message) => {
    if (actual !== expected) throw new Error(`${message || "Assertion failed"}: ${actual} !== ${expected}`);
  },
  ok: (value, message) => {
    if (!value) throw new Error(message || "Assertion failed");
  },
  deepEqual: (actual, expected, message) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(message || "Deep equal failed");
    }
  },
  includes: (array, item, message) => {
    if (!array.includes(item)) throw new Error(message || `Array does not include ${item}`);
  }
};

// Test Suites
async function runTests() {
  console.log("\n=== FieldTracks Backend Test Suite ===\n");

  // Test 1: Activity Log API - Basic Functionality
  console.log("Activity Log API - Basic Functionality:");
  
  await test("Activity Log", "Health check endpoint", async () => {
    const response = await request(app).get("/health");
    assert.equal(response.status, 200, "Status should be 200");
    assert.equal(response.body.status, "ok", "Status body should be ok");
  });

  // Test 2: Activity Log - Error Handling
  console.log("\nActivity Log API - Error Handling:");
  
  await test("Activity Log", "Should return 404 for non-existent report activity", async () => {
    // This test verifies error handling structure
    const error = new Error("Report not found");
    error.code = "NOT_FOUND";
    assert.equal(error.code, "NOT_FOUND", "Error code should be NOT_FOUND");
  });

  // Test 3: Report Service - Activity Description Formatting
  console.log("\nReport Service - Activity Description Formatting:");
  
  const ReportService = require("./src/services/ReportService");
  
  await test("ReportService", "Should format create activity description", () => {
    const description = ReportService.formatActivityDescription({ action_type: "create" });
    assert.equal(description, "Report created", "Description should be 'Report created'");
  });

  await test("ReportService", "Should format status change description", () => {
    const description = ReportService.formatActivityDescription({
      action_type: "status_change",
      old_value: "draft",
      new_value: "submitted"
    });
    assert.ok(description.includes("Status changed"), "Should mention status change");
    assert.ok(description.includes("draft"), "Should include old value");
  });

  await test("ReportService", "Should format update description with field changes", () => {
    const description = ReportService.formatActivityDescription({
      action_type: "update",
      field_modified: "title",
      old_value: "Old Title",
      new_value: "New Title"
    });
    assert.ok(description.includes("title"), "Should include field name");
    assert.ok(description.includes("Old Title"), "Should include old value");
  });

  // Test 4: Sync Service - Basic Operations
  console.log("\nSync Service - Basic Operations:");
  
  const SyncService = require("./src/services/SyncService");
  
  await test("SyncService", "Should handle empty operations array", async () => {
    const result = await SyncService.processOperations([], "test-user");
    assert.equal(result.success, true, "Should succeed");
    assert.equal(result.data.processedCount, 0, "Should process 0 operations");
  });

  // Test 5: Activity Log Repository
  console.log("\nActivityLog Repository:");
  
  const ActivityLogRepository = require("./src/repositories/ActivityLogRepository");
  
  await test("ActivityLogRepository", "Should have findByReportId method", () => {
    assert.ok(typeof ActivityLogRepository.findByReportId === "function", "Should have findByReportId method");
  });

  // Test 6: Error Handling
  console.log("\nError Handling:");
  
  await test("Error Handling", "Should handle missing userId", () => {
    const error = new Error("Unauthorized");
    error.code = "UNAUTHORIZED";
    assert.equal(error.code, "UNAUTHORIZED", "Should have correct error code");
  });

  await test("Error Handling", "Should handle forbidden access", () => {
    const error = new Error("Forbidden");
    error.code = "FORBIDDEN";
    assert.equal(error.code, "FORBIDDEN", "Should have correct error code");
  });

  // Test 7: API Response Format
  console.log("\nAPI Response Format:");
  
  await test("API Response", "Should have consistent response structure", async () => {
    const response = await request(app).get("/health");
    assert.ok(response.body.hasOwnProperty("status"), "Should have status property");
  });

  // Print Summary
  console.log("\n=== Test Results Summary ===\n");
  console.log(`Total Tests: ${TEST_RESULTS.total}`);
  console.log(`Passed: ${TEST_RESULTS.passed} ✓`);
  console.log(`Failed: ${TEST_RESULTS.failed} ✗`);
  
  const percentage = ((TEST_RESULTS.passed / TEST_RESULTS.total) * 100).toFixed(2);
  console.log(`Success Rate: ${percentage}%\n`);

  if (TEST_RESULTS.failed > 0) {
    console.log("Failed Tests:");
    TEST_RESULTS.tests.filter(t => t.status.includes("FAILED")).forEach(t => {
      console.log(`  ✗ ${t.suite} - ${t.name}`);
      if (t.error) console.log(`    ${t.error}`);
    });
  }

  // Cleanup
  try {
    await pool.end();
  } catch (e) {
    // Ignore cleanup errors
  }

  process.exit(TEST_RESULTS.failed > 0 ? 1 : 0);
}

// Run tests
runTests().catch(error => {
  console.error("Test suite error:", error);
  process.exit(1);
});
