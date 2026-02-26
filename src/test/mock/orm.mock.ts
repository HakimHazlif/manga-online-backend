export const mockOrmModule = {
  getDataSource: jest.fn(),
  getRepoRegistry: jest.fn(),
  getTransactionManager: jest.fn(),
  sqlQuery: jest.fn(),
  close: jest.fn()
}

export const mockComposer = {
  createModule: jest.fn(),
  createService: jest.fn(),
  createUserComposer: jest.fn()
}
