export const mockGoogleProvider = {
  getOAuthTokens: jest.fn(),
  getUser: jest.fn()
} as any
export const mockXProvider = {
  getOAuthTokens: jest.fn(),
  getUser: jest.fn()
} as any

export const mockOAuthSecurityService = {
  createState: jest.fn(),
  createPKCE: jest.fn(),
  createBasicAuth: jest.fn()
}
