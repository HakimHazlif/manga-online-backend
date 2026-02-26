export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.spec.ts'],
  testPathIgnorePatterns: ['<rootDir>/src/e2e']
  // globals: {
  //   'ts-jest': {
  //     tsconfig: 'tsconfig.test.json'
  //   }
  // }
}
