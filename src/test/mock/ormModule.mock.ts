export const mockOrmModule = {
  getRepoRegistry: jest.fn().mockReturnValue({}),
  getDataSource: jest.fn(),
  getTransactionManager: jest.fn(),
  sqlQuery: jest.fn(),
  close: jest.fn()
}
