import { BaseController } from '../../core/controllers/base.controller'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { BaseService } from '../../core/services/base.service'
import { mockPassword, mockToken } from '../../test/mock/auth.mock'
import { mockRepository } from '../../test/mock/repository.mock'
import { TypeOrmComposer } from './typeOrmComposer'
import * as UserComposerModule from '../../core/factory/userComposer'
import { TypeOrmRepositoryAdapter } from './typeormRepositoryAdapter'
import { User } from './entities/users.entity'
import { Manga } from './entities/manga.entity'

jest.mock('./typeormRepositoryAdapter')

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
    composer = new TypeOrmComposer()
  })

  describe('createRepoRegistry', () => {
    it('should create repositories for all provided entities', () => {
      composer.createRepoRegistry([User, Manga])

      expect(TypeOrmRepositoryAdapter).toHaveBeenCalledTimes(2)
      expect(TypeOrmRepositoryAdapter).toHaveBeenCalledWith(User)
      expect(TypeOrmRepositoryAdapter).toHaveBeenCalledWith(Manga)
    })

    it('should use entity name as registry key', () => {
      const mockAdapter = mockRepository<ObjectLiteral>()
      ;(TypeOrmRepositoryAdapter as jest.Mock).mockReturnValue(mockAdapter)

      composer.createRepoRegistry([User, Manga])

      const { repository: userRepo } = composer.createModule(
        'User',
        TestService,
        TestController
      )
      const { repository: mangaRepo } = composer.createModule(
        'Manga',
        TestService,
        TestController
      )

      expect(userRepo).toBe(mockAdapter)
      expect(mangaRepo).toBe(mockAdapter)
    })

    it('should handle entities passed as strings', () => {
      composer.createRepoRegistry(['CustomEntity' as any])

      expect(TypeOrmRepositoryAdapter).toHaveBeenCalledWith('CustomEntity')
    })
  })

  describe('createModule', () => {
    beforeEach(() => {
      const mockAdapter = mockRepository<ObjectLiteral>()
      ;(TypeOrmRepositoryAdapter as jest.Mock).mockReturnValue(mockAdapter)
      composer.createRepoRegistry([User, Manga])
    })

    it('should throw if createRepoRegistry was not called', () => {
      const freshComposer = new TypeOrmComposer()

      expect(() =>
        freshComposer.createModule('Manga', TestService, TestController)
      ).toThrow(
        'Call createRepoRegistry() first, or you have provided an entity name that does not exist in the repository registry.'
      )
    })

    it('should throw if entity name does not exist in registry', () => {
      expect(() =>
        composer.createModule('NonExistent' as any, TestService, TestController)
      ).toThrow(
        'Call createRepoRegistry() first, or you have provided an entity name that does not exist in the repository registry.'
      )
    })

    it('should return repository, service and controller', () => {
      const { repository, service, controller } = composer.createModule(
        'Manga',
        TestService,
        TestController
      )

      expect(repository).toBeDefined()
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

      expect(ServiceSpy).toHaveBeenCalledWith(expect.anything(), extraDep)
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
      const userAdapter = mockRepository<ObjectLiteral>()
      const mangaAdapter = mockRepository<ObjectLiteral>()

      ;(TypeOrmRepositoryAdapter as jest.Mock)
        .mockReturnValueOnce(userAdapter)
        .mockReturnValueOnce(mangaAdapter)

      composer.createRepoRegistry([User, Manga])

      const { repository: userRepo } = composer.createModule(
        'User',
        TestService,
        TestController
      )
      const { repository: mangaRepo } = composer.createModule(
        'Manga',
        TestService,
        TestController
      )

      expect(userRepo).toBe(userAdapter)
      expect(mangaRepo).toBe(mangaAdapter)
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
    beforeEach(() => {
      const mockAdapter = mockRepository<ObjectLiteral>()
      ;(TypeOrmRepositoryAdapter as jest.Mock).mockReturnValue(mockAdapter)
      composer.createRepoRegistry([User, Manga])
    })

    it('should throw if createRepoRegistry was not called', () => {
      const freshComposer = new TypeOrmComposer()

      expect(() => freshComposer.createService('Manga', TestService)).toThrow(
        'Call createRepoRegistry() first, or you have provided an entity name that does not exist in the repository registry.'
      )
    })

    it('should throw if entity name does not exist in registry', () => {
      expect(() =>
        composer.createService('NonExistent' as any, TestService)
      ).toThrow(
        'Call createRepoRegistry() first, or you have provided an entity name that does not exist in the repository registry.'
      )
    })

    it('should return service instance', () => {
      const service = composer.createService('Manga', TestService)

      expect(service).toBeInstanceOf(TestService)
    })

    it('should use correct repository for given entityName', () => {
      const ServiceSpy = jest.fn().mockImplementation((repo) => ({ repo }))

      composer.createService('User', ServiceSpy as any)

      expect(ServiceSpy).toHaveBeenCalledWith(expect.anything())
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

      expect(ServiceSpy).toHaveBeenCalledWith(expect.anything(), extraDep)
    })

    it('should work with default injection options', () => {
      expect(() => composer.createService('Manga', TestService)).not.toThrow()
    })
  })

  describe('createUserComposer', () => {
    let userComposerSpy: jest.SpyInstance

    beforeEach(() => {
      const mockAdapter = mockRepository<ObjectLiteral>()
      ;(TypeOrmRepositoryAdapter as jest.Mock).mockReturnValue(mockAdapter)
      composer.createRepoRegistry([User])

      userComposerSpy = jest
        .spyOn(UserComposerModule, 'UserComposer')
        .mockImplementation(function (repo: any, password: any, token: any) {
          return { userRepository: repo, password, token }
        } as any)
    })

    afterEach(() => {
      userComposerSpy.mockRestore()
    })

    it('should throw if createRepoRegistry was not called', () => {
      const freshComposer = new TypeOrmComposer()

      expect(() =>
        freshComposer.createUserComposer(mockPassword as any, mockToken as any)
      ).toThrow(
        "Call createRepoRegistry() first that necessarily contains 'User' entity. Ensure that 'User' entity implements 'IUser'"
      )
    })

    it('should throw if User entity is not in registry', () => {
      const freshComposer = new TypeOrmComposer()
      freshComposer.createRepoRegistry([Manga])

      expect(() =>
        freshComposer.createUserComposer(mockPassword as any, mockToken as any)
      ).toThrow(
        "Call createRepoRegistry() first that necessarily contains 'User' entity. Ensure that 'User' entity implements 'IUser'"
      )
    })

    it('should return a UserComposer instance', () => {
      const result = composer.createUserComposer(
        mockPassword as any,
        mockToken as any
      )

      expect(result).toEqual(
        expect.objectContaining({
          userRepository: expect.anything(),
          password: mockPassword,
          token: mockToken
        })
      )
    })

    it('should instantiate UserComposer with User repository, password and token', () => {
      composer.createUserComposer(mockPassword as any, mockToken as any)

      expect(userComposerSpy).toHaveBeenCalledWith(
        expect.anything(),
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
