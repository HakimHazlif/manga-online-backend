import { Author } from '../../adapters/typeorm/entities/author.entity'
import { Bookmark } from '../../adapters/typeorm/entities/bookmark.entity'
import { Category } from '../../adapters/typeorm/entities/category.entity'
import { Chapter } from '../../adapters/typeorm/entities/chapter.entity'
import { Comictype } from '../../adapters/typeorm/entities/comictype.entity'
import { Comment } from '../../adapters/typeorm/entities/comment.entity'
import { CommentImage } from '../../adapters/typeorm/entities/commentImage.entity'
import { Favorite } from '../../adapters/typeorm/entities/favorite.entity'
import { Manga } from '../../adapters/typeorm/entities/manga.entity'
import { Page } from '../../adapters/typeorm/entities/page.entity'
import { PermissionRole } from '../../adapters/typeorm/entities/permissionRole.entity'
import { Permission } from '../../adapters/typeorm/entities/permissions.entity'
import { Post } from '../../adapters/typeorm/entities/post.entity'
import { Rating } from '../../adapters/typeorm/entities/rating.entity'
import { Reaction } from '../../adapters/typeorm/entities/reaction.entity'
import { Role } from '../../adapters/typeorm/entities/role.entity'
import { User } from '../../adapters/typeorm/entities/users.entity'
import { TypeOrmComposer } from '../../adapters/typeorm/typeOrmComposer'
import { TypeOrmModule } from '../../adapters/typeorm/typeOrmModule.class'
import { mockOrmModule } from '../../test/mock/ormModule.mock'
import { OrmModuleFactory } from './ormModuleFactory'

jest.mock('../../adapters/typeorm/typeOrmModule.class.ts')
jest.mock('../../adapters/typeorm/typeOrmComposer')
// jest.mock('../../adapters/typeorm/typeOrmModule.class')
// jest.mock('../../adapters/typeorm/typeOrmComposer')

describe('OrmModuleFactory', () => {
  let createSpy: jest.SpyInstance
  let mockComposer: jest.Mocked<TypeOrmComposer>

  beforeEach(() => {
    jest.clearAllMocks()

    createSpy = jest
      .spyOn(TypeOrmModule, 'create')
      .mockReturnValue(mockOrmModule as any)

    mockComposer = {
      createRepoRegistry: jest.fn(),
      getRepoRegistry: jest.fn(),
      createModule: jest.fn(),
      createService: jest.fn()
    } as any
    ;(TypeOrmComposer as jest.Mock).mockImplementation(() => mockComposer)
  })

  afterEach(() => {
    createSpy.mockRestore()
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

        expect(composer).toBe(mockComposer)
      })

      it('should instantiate TypeOrmComposer', () => {
        OrmModuleFactory.getModule('TypeORM')

        expect(TypeOrmComposer).toHaveBeenCalledTimes(1)
      })

      it('should call createRepoRegistry with all entities', () => {
        OrmModuleFactory.getModule('TypeORM')

        expect(mockComposer.initializeRepoRegistry).toHaveBeenCalledWith([
          Author,
          Bookmark,
          Category,
          Chapter,
          Comictype,
          Comment,
          CommentImage,
          Favorite,
          Manga,
          Page,
          Permission,
          PermissionRole,
          Post,
          Rating,
          Reaction,
          Role,
          User
        ])
      })

      it('should call createRepoRegistry with exactly 17 entities', () => {
        OrmModuleFactory.getModule('TypeORM')

        const [[entities]] = mockComposer.initializeRepoRegistry.mock.calls
        expect(entities).toHaveLength(17)
      })

      it('should return both ormModule and composer', () => {
        const result = OrmModuleFactory.getModule('TypeORM')

        expect(result).toEqual({
          ormModule: mockOrmModule,
          composer: mockComposer
        })
      })
    })

    describe('invalid ORM name', () => {
      it('should throw error for unsupported ORM name', () => {
        expect(() => OrmModuleFactory.getModule('MongoDB' as any)).toThrow(
          'the type must be one of these TypeORM'
        )
      })

      it('should throw error for undefined ORM name', () => {
        expect(() => OrmModuleFactory.getModule(undefined as any)).toThrow()
      })
    })
  })
})
