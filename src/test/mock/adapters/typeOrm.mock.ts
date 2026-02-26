export const mockConfig = {
  type: 'mysql',
  host: 'localhost',
  port: 3306,
  username: 'test',
  password: 'test',
  database: 'test'
} as any

export class TestEntity {
  id: number
  title: string
  age: number
}

export const mockTypeOrmRepo = {
  find: jest.fn(),
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  findOneBy: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
  increment: jest.fn()
}

export const mockDataSource = {
  getRepository: jest.fn().mockReturnValue(mockTypeOrmRepo),
  query: jest.fn(),
  transaction: jest.fn()
}

export const mockDataSourceManager = {
  initialize: jest.fn(),
  getDataSource: jest.fn().mockReturnValue(mockDataSource),
  isReady: jest.fn().mockReturnValue(true),
  close: jest.fn()
}
