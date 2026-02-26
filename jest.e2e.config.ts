export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src/e2e'],
  testMatch: ['**/*.e2e.spec.ts'],

  // ✅ longer timeout for DB operations
  testTimeout: 30000
}
