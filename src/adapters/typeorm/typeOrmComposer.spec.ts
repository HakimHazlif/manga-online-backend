import { BaseController } from '../../core/controllers/base.controller'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { BaseService } from '../../core/services/base.service'
import { mockPassword, mockToken } from '../../test/mock/auth.mock'
import { mockRepository } from '../../test/mock/repository.mock'
import { TypeOrmComposer } from './typeOrmComposer'
import * as UserComposerModule from '../../core/factory/userComposer'

const mockRepoRegistry = {
  User: mockRepository<ObjectLiteral>(),
  Manga: mockRepository<ObjectLiteral>()
}

const mockOrmModule = {
  getRepoRegistry: jest.fn().mockReturnValue(mockRepoRegistry)
}

class TestService extends BaseService<ObjectLiteral> {
  constructor(repo: any, ...deps: any[]) {
    super(repo, 'test')
  }
}

class TestController extends BaseController<ObjectLiteral, TestService> {
  constructor(service: TestService, ...deps: any[]) {
    super(service)
  }
}

describe('TypeOrmComposer', () => {
  let composer: TypeOrmComposer

  beforeEach(() => {
    jest.clearAllMocks()
    composer = new TypeOrmComposer(mockOrmModule as any)
  })

  describe('constructor', () => {
    it('should call getRepoRegistry on ormModule', () => {
      expect(mockOrmModule.getRepoRegistry).toHaveBeenCalled()
    })
  })

  describe('createModule', () => {
    it('should return repository, service and controller', () => {
      const { repository, service, controller } = composer.createModule(
        'Manga',
        TestService,
        TestController
      )

      expect(repository).toBe(mockRepoRegistry.Manga)
      expect(service).toBeInstanceOf(TestService)
      expect(controller).toBeInstanceOf(TestController)
    })

    it('should inject dependencies into service', () => {
      const extraDep = { extra: true }
      const ServiceSpy = jest.fn().mockImplementation((repo, dep) => ({
        repo,
        dep
      }))

      composer.createModule('Manga', ServiceSpy as any, TestController, {
        injectIntoService: [extraDep]
      })

      expect(ServiceSpy).toHaveBeenCalledWith(mockRepoRegistry.Manga, extraDep)
    })

    it('should inject dependencies into controller', () => {
      const extraDep = { extra: true }
      const ControllerSpy = jest.fn().mockImplementation((service, dep) => ({
        service,
        dep
      }))

      composer.createModule('Manga', TestService, ControllerSpy as any, {
        injectIntoController: [extraDep]
      })

      expect(ControllerSpy).toHaveBeenCalledWith(
        expect.any(TestService),
        extraDep
      )
    })

    it('should use correct repository for given entityName', () => {
      const { repository } = composer.createModule(
        'User',
        TestService,
        TestController
      )

      expect(repository).toBe(mockRepoRegistry.User)
    })

    it('should work with empty injection options', () => {
      expect(() =>
        composer.createModule('Manga', TestService, TestController, {
          injectIntoService: [],
          injectIntoController: []
        })
      ).not.toThrow()
    })

    it('should work with default injection options', () => {
      expect(() =>
        composer.createModule('Manga', TestService, TestController)
      ).not.toThrow()
    })
  })

  describe('createService', () => {
    it('should return service instance', () => {
      const service = composer.createService('Manga', TestService)

      expect(service).toBeInstanceOf(TestService)
    })

    it('should use correct repository for given entityName', () => {
      const ServiceSpy = jest.fn().mockImplementation((repo) => ({ repo }))

      composer.createService('User', ServiceSpy as any)

      expect(ServiceSpy).toHaveBeenCalledWith(mockRepoRegistry.User)
    })

    it('should inject dependencies into service', () => {
      const extraDep = { extra: true }
      const ServiceSpy = jest.fn().mockImplementation((repo, dep) => ({
        repo,
        dep
      }))

      composer.createService('Manga', ServiceSpy as any, {
        injectIntoService: [extraDep]
      })

      expect(ServiceSpy).toHaveBeenCalledWith(mockRepoRegistry.Manga, extraDep)
    })

    it('should work with default injection options', () => {
      expect(() => composer.createService('Manga', TestService)).not.toThrow()
    })
  })

  describe('createUserComposer', () => {
    let userComposerSpy: jest.SpyInstance

    beforeEach(() => {
      userComposerSpy = jest
        .spyOn(UserComposerModule, 'UserComposer')
        .mockImplementation(function (repo: any, password: any, token: any) {
          return { userRepository: repo, password, token }
        } as any)
    })

    afterEach(() => {
      userComposerSpy.mockRestore()
    })

    it('should return a UserComposer instance', () => {
      const result = composer.createUserComposer(
        mockPassword as any,
        mockToken as any
      )

      expect(result).toEqual(
        expect.objectContaining({
          userRepository: mockRepoRegistry.User,
          password: mockPassword,
          token: mockToken
        })
      )
    })

    it('should instantiate UserComposer with User repository, password and token', () => {
      composer.createUserComposer(mockPassword as any, mockToken as any)

      expect(userComposerSpy).toHaveBeenCalledWith(
        mockRepoRegistry.User,
        mockPassword,
        mockToken
      )
    })

    it('should create a new instance on each call', () => {
      composer.createUserComposer(mockPassword as any, mockToken as any)
      composer.createUserComposer(mockPassword as any, mockToken as any)

      expect(userComposerSpy).toHaveBeenCalledTimes(2)
    })
  })
})
