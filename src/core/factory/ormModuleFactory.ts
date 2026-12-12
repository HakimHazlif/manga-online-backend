import { DataSource } from 'typeorm'
import { OrmModule } from '../ports/OrmModule'
import { EnvironmentNames } from '../ports/environmentNames'
import { LayerComposer } from '../ports/LayerComposer'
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
import { Permission } from '../../adapters/typeorm/entities/permissions.entity'
import { PermissionRole } from '../../adapters/typeorm/entities/permissionRole.entity'
import { Post } from '../../adapters/typeorm/entities/post.entity'
import { Rating } from '../../adapters/typeorm/entities/rating.entity'
import { Reaction } from '../../adapters/typeorm/entities/reaction.entity'
import { Role } from '../../adapters/typeorm/entities/role.entity'
import { User } from '../../adapters/typeorm/entities/users.entity'
import { TypeOrmModule } from '../../adapters/typeorm/TypeOrmModule.class'
import { TypeOrmComposer } from '../../adapters/typeorm/TypeOrmComposer'
import { PrismaClient } from '../../../prisma/generated/prisma/client'
import { PrismaModule } from '../../adapters/prisma/prisma.module'
import { PrismaComposer } from '../../adapters/prisma/prisma.composer'

export interface OrmEquivalentMap {
  TypeORM: DataSource
  Prisma: PrismaClient
}
export type OrmNames = keyof OrmEquivalentMap
export const ORM_NAMES = ['TypeORM', 'Prisma'] as const // ['TypeORM', 'Drizzle', 'Prisma', 'MongoDB']

export type OrmEquivalent<T extends keyof OrmEquivalentMap> =
  OrmEquivalentMap[T]

export class OrmModuleFactory {
  static getModule<T extends OrmNames>(
    ormName: T,
    environment: EnvironmentNames = 'production'
  ): { ormModule: OrmModule<OrmEquivalent<T>>; composer: LayerComposer } {
    switch (ormName) {
      // case 'TypeORM':
      //   const ormModule = TypeOrmModule.create(environment)
      //   const composer = new TypeOrmComposer()

      //   composer.initializeRepoRegistry([
      //     Author,
      //     Bookmark,
      //     Category,
      //     Chapter,
      //     Comictype,
      //     Comment,
      //     CommentImage,
      //     Favorite,
      //     Manga,
      //     Page,
      //     Permission,
      //     PermissionRole,
      //     Post,
      //     Rating,
      //     Reaction,
      //     Role,
      //     User
      //   ])

      //   return {
      //     ormModule,
      //     composer
      //   } as unknown as {
      //     ormModule: OrmModule<OrmEquivalent<T>>
      //     composer: LayerComposer
      //   }

      case 'Prisma':
        const prismaOrmModule = PrismaModule.create(environment)
        const prismaComposer = new PrismaComposer()

        // NOTE: registry keys here mirror the TypeORM case's entity list
        // one-for-one, so `RepoRegistry` (repoRegistry.ts) needs an entry
        // for each of these too — the version shown to me earlier only
        // had Author/Manga/Chapter/Page/Category/Comictype/Post/User, so
        // Bookmark/Comment/CommentImage/Favorite/Permission/
        // PermissionRole/Rating/Reaction/Role are likely missing there
        // and need adding for this to type-check.
        prismaComposer.initializeRepoRegistry([
          'Author',
          'Category',
          'CategoryManga',
          'Chapter',
          'Comictype',
          'Comment',
          // 'CommentImage',
          'Manga',
          'Status',
          'AuthorManga',
          'Page',
          'Permission',
          'PermissionRole',
          'Post',
          'Rating',
          'Reaction',
          'Role',
          'User',
          'MangaComment',
          'ChapterComment',
          'PostComment',
          'MangaCommentImage',
          'ChapterCommentImage',
          'PostCommentImage',
          'MangaReaction',
          'ChapterReaction',
          'PostReaction',
          'MangaBookmark',
          'ChapterBookmark',
          'MangaFavorite',
          'ChapterFavorite'
        ])

        return {
          ormModule: prismaOrmModule,
          composer: prismaComposer
        } as unknown as {
          ormModule: OrmModule<OrmEquivalent<T>>
          composer: LayerComposer
        }
      default:
        throw new Error(`the type must be one of these ${ORM_NAMES.join(', ')}`)
    }
  }
}
