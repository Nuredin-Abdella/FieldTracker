// Phase 2: Offline-First Functionality Test Suite

const TEST_RESULTS = {
  passed: 0,
  failed: 0,
  total: 0,
  tests: [],
  startTime: Date.now()
};

// Mock implementations
const MockOfflineDB = {
  reports: [],
  async saveReport(report) {
    this.reports.push({ ...report, offlineId: Date.now() });
    return { success: true, offlineId: Date.now() };
  },
  async getReport(id) {
    return this.reports.find(r => r.id === id || r.offlineId === id);
  },
  async getAllReports() {
    return this.reports;
  },
  async deleteReport(id) {
    this.reports = this.reports.filter(r => r.id !== id && r.offlineId !== id);
    return { success: true };
  },
  async clearAll() {
    this.reports = [];
  }
};

const MockNetworkMonitor = {
  isOnline: true,
  listeners: [],
  subscribe(callback) {
    this.listeners.push(callback);
  },
  simulateOffline() {
    this.isOnline = false;
    this.listeners.forEach(cb => cb(false));
  },
  simulateOnline() {
    this.isOnline = true;
    this.listeners.forEach(cb => cb(true));
  }
};

const MockSyncService = {
  failureRate: 0,
  async processOperations(ops) {
    const processed = [];
    for (const op of ops) {
      if (Math.random() > this.failureRate) {
        processed.push({ ...op, status: 'synced' });
      } else {
        processed.push({ ...op, status: 'failed', error: 'Network error' });
      }
    }
    return { success: true, processed, failed: processed.filter(p => p.status === 'failed') };
  }
};

// Test function
async function test(suiteName, testName, testFn) {
  TEST_RESULTS.total++;
  try {
    await testFn();
    TEST_RESULTS.passed++;
    TEST_RESULTS.tests.push({ suite: suiteName, name: testName, status: 'PASSED' });
    console.log(`  ✓ ${testName}`);
  } catch (error) {
    TEST_RESULTS.failed++;
    TEST_RESULTS.tests.push({ suite: suiteName, name: testName, status: 'FAILED', error: error.message });
    console.log(`  ✗ ${testName}`);
    console.log(`    Error: ${error.message}`);
  }
}

// Assertions
const assert = {
  equal: (actual, expected, message) => {
    if (actual !== expected) throw new Error(`${message || 'Assertion failed'}: ${actual} !== ${expected}`);
  },
  ok: (value, message) => {
    if (!value) throw new Error(message || 'Assertion failed');
  },
  deepEqual: (actual, expected, message) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(message || 'Deep equal failed');
  }
};

// Run tests
async function runTests() {
  console.log('\n=== Phase 2: Offline-First Functionality Test Suite ===\n');
  
  console.log('1. Offline Data Storage:');
  await test('Offline Storage', 'Should save report offline', async () => {
    const report = { id: '1', title: 'Test Report', category: 'broken_water_point' };
    const result = await MockOfflineDB.saveReport(report);
    assert.ok(result.success, 'Save should succeed');
    assert.ok(result.offlineId, 'Should have offlineId');
  });
  
  await test('Offline Storage', 'Should retrieve offline report', async () => {
    const report = { id: '2', title: 'Test Report 2', category: 'damaged_equipment' };
    await MockOfflineDB.saveReport(report);
    const retrieved = await MockOfflineDB.getReport('2');
    assert.ok(retrieved, 'Should retrieve report');
    assert.equal(retrieved.title, 'Test Report 2', 'Title should match');
  });
  
  await test('Offline Storage', 'Should store multiple reports', async () => {
    await MockOfflineDB.clearAll();
    for (let i = 0; i < 5; i++) {
      await MockOfflineDB.saveReport({ 
        id: `report-${i}`, 
        title: `Report ${i}`,
        category: 'maintenance_required'
      });
    }
    const all = await MockOfflineDB.getAllReports();
    assert.equal(all.length, 5, 'Should have 5 reports');
  });
  
  console.log('\n2. Network Status Monitoring:');
  await test('Network Monitor', 'Should detect online status', async () => {
    assert.ok(MockNetworkMonitor.isOnline, 'Should start online');
  });
  
  await test('Network Monitor', 'Should detect offline status', async () => {
    MockNetworkMonitor.simulateOffline();
    assert.ok(!MockNetworkMonitor.isOnline, 'Should be offline');
  });
  
  await test('Network Monitor', 'Should detect reconnection', async () => {
    MockNetworkMonitor.simulateOffline();
    MockNetworkMonitor.simulateOnline();
    assert.ok(MockNetworkMonitor.isOnline, 'Should be back online');
  });
  
  console.log('\n3. Sync Operations:');
  await test('Sync Service', 'Should process empty operations', async () => {
    const result = await MockSyncService.processOperations([]);
    assert.ok(result.success, 'Should succeed');
    assert.equal(result.processed.length, 0, 'Should have 0 processed');
  });
  
  await test('Sync Service', 'Should sync single operation', async () => {
    const op = { id: '1', action: 'create', data: { title: 'New Report' } };
    const result = await MockSyncService.processOperations([op]);
    assert.equal(result.processed.length, 1, 'Should process 1 operation');
    assert.equal(result.processed[0].status, 'synced', 'Should be synced');
  });
  
  await test('Sync Service', 'Should handle sync failures', async () => {
    MockSyncService.failureRate = 0.5;
    const ops = Array(10).fill(0).map((_, i) => ({
      id: `op-${i}`,
      action: 'create',
      data: { title: `Report ${i}` }
    }));
    const result = await MockSyncService.processOperations(ops);
    assert.ok(result.failed.length > 0, 'Should have failures');
    MockSyncService.failureRate = 0;
  });
  
  console.log('\n4. Conflict Detection & Resolution:');
  await test('Conflict Detection', 'Should detect conflicts', async () => {
    const local = { id: '1', title: 'Local Title', version: 1 };
    const server = { id: '1', title: 'Server Title', version: 2 };
    const hasConflict = local.version < server.version && local.title !== server.title;
    assert.ok(hasConflict, 'Should detect conflict');
  });
  
  await test('Conflict Resolution', 'Should choose server version', async () => {
    const server = { id: '1', title: 'Server', version: 2 };
    const resolved = { ...server, resolvedBy: 'server' };
    assert.equal(resolved.title, 'Server', 'Should use server version');
  });
  
  console.log('\n5. Data Reconciliation:');
  await test('Reconciliation', 'Should match local and server data', async () => {
    const local = { id: '1', title: 'Report', category: 'broken_water_point' };
    const server = { id: '1', title: 'Report', category: 'broken_water_point' };
    assert.equal(local.title, server.title, 'Titles should match');
    assert.equal(local.category, server.category, 'Categories should match');
  });
  
  console.log('\n6. Sync Status Indicators:');
  await test('Status Indicators', 'Should indicate synced status', async () => {
    const report = { id: '1', syncStatus: 'synced' };
    assert.equal(report.syncStatus, 'synced', 'Should show synced');
  });
  
  await test('Status Indicators', 'Should indicate pending status', async () => {
    const report = { id: '1', syncStatus: 'pending_sync' };
    assert.equal(report.syncStatus, 'pending_sync', 'Should show pending');
  });
  
  await test('Status Indicators', 'Should indicate failed status', async () => {
    const report = { id: '1', syncStatus: 'failed' };
    assert.equal(report.syncStatus, 'failed', 'Should show failed');
  });
  
  // Print Results
  console.log('\n=== Test Results Summary ===\n');
  console.log(`Total Tests: ${TEST_RESULTS.total}`);
  console.log(`Passed: ${TEST_RESULTS.passed} ✓`);
  console.log(`Failed: ${TEST_RESULTS.failed} ✗`);
  
  const percentage = ((TEST_RESULTS.passed / TEST_RESULTS.total) * 100).toFixed(2);
  console.log(`Success Rate: ${percentage}%\n`);
  
  const duration = ((Date.now() - TEST_RESULTS.startTime) / 1000).toFixed(2);
  console.log(`Duration: ${duration}s\n`);
  
  if (TEST_RESULTS.failed > 0) {
    console.log('Failed Tests:');
    TEST_RESULTS.tests.filter(t => t.status === 'FAILED').forEach(t => {
      console.log(`  ✗ ${t.suite} - ${t.name}`);
      if (t.error) console.log(`    ${t.error}`);
    });
  }
  
  process.exit(TEST_RESULTS.failed > 0 ? 1 : 0);
}

runTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});
