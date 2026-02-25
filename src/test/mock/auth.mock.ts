export const mockPassword = {
  hashPassword: jest.fn(),
  correctPassword: jest.fn()
}

export const mockToken = {
  signToken: jest.fn(),
  verifyToken: jest.fn(),
  generatePasswordResetToken: jest.fn(),
  tokenHash: jest.fn()
}
