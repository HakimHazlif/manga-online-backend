export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src/e2e'],
  testMatch: ['**/*.e2e.spec.ts'],

  // ✅ longer timeout for DB operations
  testTimeout: 30000,

  // globalSetup: '<rootDir>/src/e2e/setup/globalSetup.ts',

  setupFiles: ['<rootDir>/src/e2e/setup/loadEnv.ts'],

  setupFilesAfterEnv: ['<rootDir>/src/e2e/setup/testLifecycle.ts'],

  testPathIgnorePatterns: ['<rootDir>/src/e2e/typeorm.e2e.spec.ts'],

  reporters: ['default', '<rootDir>/src/e2e/setup/reporter.ts']
}
