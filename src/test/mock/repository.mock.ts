// test/mock/mockRepository.ts
export function mockRepository<T>() {
  return {
    findOne: jest.fn(),
    findAndCount: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    findOneAndUpdate: jest.fn(),
    delete: jest.fn(),
    increment: jest.fn()
  }
}
