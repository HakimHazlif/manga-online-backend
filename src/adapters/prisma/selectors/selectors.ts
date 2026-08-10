import { TAuthor } from '../../../features/author/author.interface'
import { TAuthorManaga } from '../../../features/category/authorManga.interface'
import { TCategory } from '../../../features/category/category.interface'
import { TCategoryManga } from '../../../features/category/categoryManga.interface'
import { TManga } from '../../../features/manga/manga.interface'
import { TPermission } from '../../../features/permission/permission.interface'
import { TPermissionRole } from '../../../features/permission/permissionRole/permissionRole.interface'
import { TRole } from '../../../features/permission/role/role.interface'
import { TUser } from '../../../features/user/user.interface'
import { ModelSelectorConfig, PrismaSelectorsMap } from '../prisma.selectors'
import { authorSelector } from './author.selector'
import { bookmarkSelector } from './bookmark.selector'
import { categorySelector } from './category.selector'
import { chapterSelector } from './chapter.selector'
import { comictypeSelector } from './comictype.selector'
import { commentSelector } from './comment.selector'
import { favoriteSelector } from './favorite.selector'
import { mangaSelector } from './manga.selector'
import { pageSelector } from './page.selector'
import { permissionSelector } from './permission.selector'
import { postSelector } from './post.selector'
import { ratingSelector } from './rating.selector'
import { reactionSelector } from './reaction.selector'
import { roleSelector } from './role.selector'
import { statusSelector } from './status.selector'
import { userSelector } from './user.selector'

const common = {
  id: true,
  createdAt: true,
  updatedAt: true
}

export const prismaSelectors: PrismaSelectorsMap = new Map<
  string,
  ModelSelectorConfig
>([
  [
    'user',
    {
      select: {
        ...userSelector,
        ...common
      },
      relations: {
        role: { select: roleSelector },
        permissions: {
          select: {
            role: {
              select: {
                ...roleSelector,
                permissionRoles: {
                  select: { permission: { select: permissionSelector } }
                }
              }
            }
          },
          refine: (data: TUser & TRole) => {
            const { permissionRoles, ...role } = data.role
            return {
              ...data,
              role,
              permissions: permissionRoles.map(
                (el: TPermissionRole) => el.permission
              )
            }
          }
        },
        manga: { select: mangaSelector },
        chapter: { select: chapterSelector },
        posts: { select: postSelector },
        bookmarks: { select: bookmarkSelector },
        favorites: { select: favoriteSelector },
        ratings: { select: ratingSelector },
        comment: { select: commentSelector },
        reactions: { select: reactionSelector }
      }
    }
  ],
  [
    'manga',
    {
      select: {
        ...mangaSelector,
        ...common
      },
      relations: {
        categories: {
          select: { category: { select: categorySelector } },
          refine: (data: TManga) => ({
            ...data,
            categories: data.categories.map((el: TCategoryManga) => el.category)
          })
        },
        authors: {
          select: {
            type: true,
            author: { select: authorSelector }
          },
          refine: (data: TManga) => ({
            ...data,
            authors: data.authors.map((el: TAuthorManaga) => ({
              ...el,
              ...el.author
            }))
          })
        }
      }
    }
  ],
  [
    'comictype',
    {
      select: {
        ...comictypeSelector,
        ...common
      },
      relations: {
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'status',
    {
      select: {
        ...statusSelector,
        ...common
      },
      relations: {
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'category',
    {
      select: {
        ...categorySelector,
        ...common
      },
      relations: {
        manga: {
          select: { manga: { select: mangaSelector } },
          refine: (data: TCategory) => ({
            ...data,
            manga: data.manga.map((el: TCategoryManga) => el.manga)
          })
        }
      }
    }
  ],
  [
    'chapter',
    {
      select: {
        ...chapterSelector,
        ...common
      },
      relations: {
        manga: { select: mangaSelector },
        user: { select: userSelector },
        pages: { select: pageSelector },
        bookmarks: { select: bookmarkSelector },
        favorites: { select: favoriteSelector }
      }
    }
  ],
  [
    'page',
    {
      select: { ...pageSelector, ...common },
      relations: { chapter: { select: chapterSelector } }
    }
  ],
  [
    'author',
    {
      select: { ...authorSelector, ...common },
      relations: {
        manga: {
          select: { manga: { select: mangaSelector } },
          refine: (data: TAuthor) => ({
            ...data,
            manga: data.manga.map((el: TAuthorManaga) => el.manga)
          })
        }
      }
    }
  ],
  [
    'bookmark',
    {
      select: {
        ...bookmarkSelector,
        ...common
      },
      relations: {
        user: { select: userSelector },
        manga: { select: mangaSelector },
        chapter: { select: chapterSelector }
      }
    }
  ],
  [
    'favorite',
    {
      select: {
        ...favoriteSelector,
        ...common
      },
      relations: {
        user: { select: userSelector },
        manga: { select: mangaSelector },
        chapter: { select: chapterSelector }
      }
    }
  ],
  [
    'rating',
    {
      select: {
        ...ratingSelector,
        ...common
      },
      relations: {
        user: { select: userSelector },
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'post',
    {
      select: { ...postSelector, ...common },
      relations: {
        user: { select: userSelector },
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'comment',
    {
      select: { ...commentSelector, ...common },
      relations: {
        user: { select: userSelector },
        reactions: { select: { ...reactionSelector, ...common } }
      }
    }
  ],
  [
    'reaction',
    {
      select: {
        ...reactionSelector,
        ...common
      },
      relations: {
        user: { select: userSelector },
        comment: { select: commentSelector }
      }
    }
  ],
  [
    'permission',
    {
      select: { ...permissionSelector, ...common },
      relations: {
        permissionRoles: {
          select: {
            role: { select: roleSelector }
          },
          refine: (data: TPermission) => ({
            ...data,
            roles: data.permissionRoles.map((el: TPermissionRole) => el.role)
          })
        }
      }
    }
  ],
  [
    'role',
    {
      select: { ...roleSelector, ...common },
      relations: {
        permissionRoles: {
          select: { permission: { select: roleSelector } },
          refine: (data: TRole) => ({
            ...data,
            permissions: data.permissionRoles.map(
              (el: TPermissionRole) => el.permission
            )
          })
        }
      }
    }
  ]
])
