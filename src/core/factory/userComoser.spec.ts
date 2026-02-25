import { AuthController } from '../../features/user/auth/auth.controller'
import { AuthService } from '../../features/user/auth/auth.service'
import { OAuthController } from '../../features/user/oauth/oauth.controller'
import { OAuthService } from '../../features/user/oauth/oauth.service'
import { UserController } from '../../features/user/user.controller'
import { UserService } from '../../features/user/user.service'
import { mockPassword, mockToken } from '../../test/mock/auth.mock'
import {
  mockGoogleProvider,
  mockOAuthSecurityService,
  mockXProvider
} from '../../test/mock/oauth.mock'
import { mockRepository } from '../../test/mock/repository.mock'
import { UserComposer } from './userComposer'

jest.mock('../../features/user/user.service')
jest.mock('../../features/user/user.controller')
jest.mock('../../features/user/auth/auth.service')
jest.mock('../../features/user/auth/auth.controller')
jest.mock('../../features/user/oauth/OAuth.service')
jest.mock('../../features/user/oauth/oauth.controller')
jest.mock('../../features/user/oauth/oauthSecurity.service')

describe('UserComposer', () => {
  let composer: UserComposer

  beforeEach(() => {
    jest.clearAllMocks()
    composer = new UserComposer(
      mockRepository as any,
      mockPassword as any,
      mockToken as any
    )
  })

  describe('constructor', () => {
    it('should instantiate UserService with userRepository', () => {
      expect(UserService).toHaveBeenCalledWith(mockRepository)
    })

    it('should instantiate UserController with userService instance', () => {
      const userServiceInstance = (UserService as jest.Mock).mock.instances[0]
      expect(UserController).toHaveBeenCalledWith(userServiceInstance)
    })

    it('should instantiate AuthService with userRepository and password', () => {
      expect(AuthService).toHaveBeenCalledWith(mockRepository, mockPassword)
    })

    it('should instantiate AuthController with authService, userService, password and token', () => {
      const authServiceInstance = (AuthService as jest.Mock).mock.instances[0]
      const userServiceInstance = (UserService as jest.Mock).mock.instances[0]

      expect(AuthController).toHaveBeenCalledWith(
        authServiceInstance,
        userServiceInstance,
        mockPassword,
        mockToken
      )
    })
  })

  describe('getUserModule', () => {
    it('should return userRepository', () => {
      const { userRepository } = composer.getUserModule()
      expect(userRepository).toBe(mockRepository)
    })

    it('should return UserService instance', () => {
      const { userService } = composer.getUserModule()
      expect(userService).toBeInstanceOf(UserService)
    })

    it('should return UserController instance', () => {
      const { userController } = composer.getUserModule()
      expect(userController).toBeInstanceOf(UserController)
    })

    it('should return the same instances on multiple calls', () => {
      const first = composer.getUserModule()
      const second = composer.getUserModule()

      expect(first.userService).toBe(second.userService)
      expect(first.userController).toBe(second.userController)
    })
  })

  describe('getAuthModule', () => {
    it('should return AuthService instance', () => {
      const { authService } = composer.getAuthModule()
      expect(authService).toBeInstanceOf(AuthService)
    })

    it('should return AuthController instance', () => {
      const { authController } = composer.getAuthModule()
      expect(authController).toBeInstanceOf(AuthController)
    })

    it('should return the same instances on multiple calls', () => {
      const first = composer.getAuthModule()
      const second = composer.getAuthModule()

      expect(first.authService).toBe(second.authService)
      expect(first.authController).toBe(second.authController)
    })
  })

  describe('createOAuthModule', () => {
    it('should return oauthService and oauthController', () => {
      const { oauthService, oauthController } = composer.createOAuthModule([
        mockGoogleProvider,
        mockXProvider
      ])

      expect(oauthService).toBeDefined()
      expect(oauthController).toBeDefined()
    })

    it('should return OAuthService instance', () => {
      const { oauthService } = composer.createOAuthModule([
        mockGoogleProvider,
        mockXProvider
      ])

      expect(oauthService).toBeInstanceOf(OAuthService)
    })

    it('should return OAuthController instance', () => {
      const { oauthController } = composer.createOAuthModule([
        mockGoogleProvider,
        mockXProvider
      ])

      expect(oauthController).toBeInstanceOf(OAuthController)
    })

    it('should create new instances on each call', () => {
      const first = composer.createOAuthModule([
        mockGoogleProvider,
        mockXProvider
      ])
      const second = composer.createOAuthModule([
        mockGoogleProvider,
        mockXProvider
      ])

      expect(first.oauthService).not.toBe(second.oauthService)
      expect(first.oauthController).not.toBe(second.oauthController)
    })
  })
})
