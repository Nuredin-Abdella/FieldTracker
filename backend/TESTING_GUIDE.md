# Backend Testing Guide - FieldTracks

## Overview

Comprehensive test suite for FieldTracks backend API covering:
- Activity Log endpoint
- Report Service with new functionality
- Sync Service and operations
- Full integration workflows
- Permission-based access control
- Error handling

## Test Files

### Unit Tests

**1. `backend/src/__tests__/services/ReportService.test.js`**
- Tests for `formatActivityDescription()` method
- Activity log retrieval logic
- Permission checking
- Error scenarios
- **Coverage**: 15+ test cases

**2. `backend/src/__tests__/services/SyncService.test.js`**
- Tests for operation processing
- Conflict detection
- Idempotency verification
- Performance benchmarking
- Batch operations
- **Coverage**: 20+ test cases

### Integration Tests

**3. `backend/src/__tests__/routes/ActivityLog.test.js`**
- Full HTTP endpoint testing
- Authentication and authorization
- Pagination verification
- Error responses
- User information in responses
- **Coverage**: 15+ test cases

**4. `backend/src/__tests__/integration/SyncWorkflow.test.js`**
- Complete report lifecycle with activity tracking
- Create, update, status change operations
- Activity history verification
- Sync endpoint integration
- Cross-endpoint integration
- **Coverage**: 12+ test cases

## Running Tests

### Install Dependencies

```bash
cd backend
npm install
```

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run with Coverage Report

```bash
npm run coverage
```

### Run Specific Test File

```bash
npm test -- backend/src/__tests__/routes/ActivityLog.test.js
```

### Run Tests Matching Pattern

```bash
npm test -- --grep "Activity Log"
```

## Test Database Setup

Tests use an in-memory or test database. Ensure:

1. Create `.env.test` file:
```env
DATABASE_URL=postgresql://user:password@localhost/fieldtracks_test
JWT_SECRET=test-secret-key-for-testing
NODE_ENV=test
```

2. Run migrations on test database:
```bash
npm run migrate:test
```

## Expected Test Results

### Unit Tests
- ✅ Activity description formatting for all action types
- ✅ Permission checking logic
- ✅ Error code generation
- ✅ Idempotency key handling

### Integration Tests
- ✅ Activity logged on report creation
- ✅ Activity logged on report update
- ✅ Activity logged on status change
- ✅ Chronological ordering of activities
- ✅ User information included in responses
- ✅ Permission restrictions enforced
- ✅ Pagination working correctly
- ✅ Sync operations processed
- ✅ Batch operations handled

## Coverage Goals

- **Services**: 85%+ coverage
- **Routes/Controllers**: 80%+ coverage
- **Utilities**: 90%+ coverage
- **Overall**: 85%+ coverage

## Common Issues and Solutions

### Database Connection Errors
**Problem**: Tests fail with connection refused
**Solution**: Ensure PostgreSQL is running and test database exists
```bash
createdb fieldtracks_test
npm run migrate:test
```

### Port Already in Use
**Problem**: Tests fail because port 3001 is in use
**Solution**: Change port in test configuration or kill existing process
```bash
npx lsof -i :3001  # Find process
kill -9 <PID>      # Kill it
```

### Authentication Token Issues
**Problem**: Tests fail with 401 Unauthorized
**Solution**: Verify JWT_SECRET is consistent between env and tests
```bash
# Check .env.test has JWT_SECRET
grep JWT_SECRET .env.test
```

### Timeout Issues
**Problem**: Tests timeout before completing
**Solution**: Increase timeout or optimize database queries
```javascript
it('test name', async () => {
  // test code
}, { timeout: 30000 }); // 30 second timeout
```

## Test Patterns Used

### Authentication Testing
```javascript
const response = await request(app)
  .get('/api/v1/reports')
  .set('Authorization', `Bearer ${token}`);
```

### Assertion Examples
```javascript
expect(response.status).toBe(200);
expect(response.body.success).toBe(true);
expect(Array.isArray(response.body.data)).toBe(true);
expect(response.body.data[0]).toHaveProperty('id');
```

### Setup/Teardown
```javascript
beforeAll(async () => {
  // Setup test data
});

afterAll(async () => {
  // Cleanup
  await pool.end();
});
```

## CI/CD Integration

### GitHub Actions Example
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: test
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: 18
      - run: npm ci
      - run: npm test
```

## Next Steps

1. **Run test suite**: `npm test`
2. **Review coverage**: `npm run coverage`
3. **Fix any failures**: Check specific test output
4. **Integrate into CI/CD**: Set up automated testing
5. **Monitor test health**: Track test results over time

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [Jest Expect API](https://jestjs.io/docs/expect)
- [Express Testing Best Practices](https://expressjs.com/en/guide/testing.html)
