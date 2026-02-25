export const mockService = {
  findAll: jest.fn(),
  findOneBy: jest.fn(),
  findManyBy: jest.fn(),
  findOneById: jest.fn(),
  findOneBySlug: jest.fn(),
  createOne: jest.fn(),
  createMany: jest.fn(),
  findOneAndUpdate: jest.fn(),
  update: jest.fn(),
  deleteBy: jest.fn(),
  deleteById: jest.fn()
}

export const mockUserIntractionService = {
  ...mockService,
  getInteractionCount: jest.fn()
}
