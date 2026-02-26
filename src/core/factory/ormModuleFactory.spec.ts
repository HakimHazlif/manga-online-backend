import { TypeOrmComposer } from '../../adapters/typeorm/typeOrmComposer'
import { TypeOrmModule } from '../../adapters/typeorm/typeOrmModule.class'
import { mockOrmModule } from '../../test/mock/ormModule.mock'
import { OrmModuleFactory } from './ormModuleFactory'

describe('OrmModuleFactory', () => {
  let createSpy: jest.SpyInstance
  let composerSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()

    createSpy = jest
      .spyOn(TypeOrmModule, 'create')
      .mockReturnValue(mockOrmModule as any)

    composerSpy = jest
      .spyOn(TypeOrmComposer.prototype, 'constructor' as any)
      .mockImplementation(function (this: any, ormModule: any) {
        this.repoRegistry = ormModule.getRepoRegistry()
      })
  })

  afterEach(() => {
    createSpy.mockRestore()
    composerSpy.mockRestore()
  })

  describe('getModule', () => {
    describe('TypeORM', () => {
      it('should call TypeOrmModule.create with given environment', () => {
        OrmModuleFactory.getModule('TypeORM', 'development')

        expect(createSpy).toHaveBeenCalledWith('development')
      })

      it('should call TypeOrmModule.create with production as default environment', () => {
        OrmModuleFactory.getModule('TypeORM')

        expect(createSpy).toHaveBeenCalledWith('production')
      })

      it('should return ormModule', () => {
        const { ormModule } = OrmModuleFactory.getModule('TypeORM')

        expect(ormModule).toBe(mockOrmModule)
      })

      it('should return TypeOrmComposer as composer', () => {
        const { composer } = OrmModuleFactory.getModule('TypeORM')

        expect(composer).toBeInstanceOf(TypeOrmComposer)
      })

      it('should instantiate TypeOrmComposer with ormModule', () => {
        const { composer, ormModule } = OrmModuleFactory.getModule('TypeORM')

        expect(mockOrmModule.getRepoRegistry).toHaveBeenCalled()
        expect(composer).toBeInstanceOf(TypeOrmComposer)
        expect(ormModule).toBe(mockOrmModule)
      })
    })

    describe('invalid ORM name', () => {
      it('should throw error for unsupported ORM name', () => {
        expect(() => OrmModuleFactory.getModule('MongoDB' as any)).toThrow(
          'the type must be one of these TypeORM'
        )
      })
    })
  })
})
