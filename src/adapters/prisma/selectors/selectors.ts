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

import { IRole } from '../../../features/permission/role/role.interface'
import { IUser } from '../../../features/user/user.interface'
import { IPermissionRole } from '../../../features/permission/permissionRole/permissionRole.interface'
import { IManga } from '../../../features/manga/manga.interface'
import { ICategoryManga } from '../../../features/category/categoryManga.interface'
import { IAuthorManaga } from '../../../features/category/authorManga.interface'
import { ICategory } from '../../../features/category/category.interface'
import { IAuthor } from '../../../features/author/author.interface'
import { IPermission } from '../../../features/permission/permission.interface'
import { commonSelector } from './common.selector'

export const prismaSelectors: PrismaSelectorsMap = new Map<
  string,
  ModelSelectorConfig
>([
  [
    'user',
    {
      select: {
        ...userSelector,
        ...commonSelector
      },
      include: {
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
          refine: (data: IUser & IRole) => {
            const { permissionRoles, ...role } = data.role
            return {
              ...data,
              role,
              permissions: permissionRoles.map(
                (el: IPermissionRole) => el.permission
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
        ...commonSelector
      },
      include: {
        categories: {
          select: {
            category: { select: { ...categorySelector, id: true } }
          },
          refine: (data: IManga & { categories: ICategoryManga[] }) => ({
            ...data,
            categories: data.categories.map((el: ICategoryManga) => el.category)
          })
        },
        authors: {
          select: {
            type: true,
            author: { select: authorSelector }
          },
          refine: (data: IManga) => ({
            ...data,
            authors: data.authors.map((el: IAuthorManaga) => ({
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
        ...commonSelector
      },
      include: {
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'status',
    {
      select: {
        ...statusSelector,
        ...commonSelector
      },
      include: {
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'category',
    {
      select: {
        ...categorySelector,
        ...commonSelector
      },
      include: {
        manga: {
          select: { manga: { select: mangaSelector } },
          refine: (data: ICategory & { manga: ICategoryManga[] }) => ({
            ...data,
            manga: data.manga.map((el: ICategoryManga) => el.manga)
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
        ...commonSelector
      },
      include: {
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
      select: { ...pageSelector, ...commonSelector },
      include: { chapter: { select: chapterSelector } }
    }
  ],
  [
    'author',
    {
      select: { ...authorSelector, ...commonSelector },
      include: {
        manga: {
          select: { manga: { select: mangaSelector } },
          refine: (data: IAuthor) => ({
            ...data,
            manga: data.manga.map((el: IAuthorManaga) => el.manga)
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
        ...commonSelector
      },
      include: {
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
        ...commonSelector
      },
      include: {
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
        ...commonSelector
      },
      include: {
        user: { select: userSelector },
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'post',
    {
      select: { ...postSelector, ...commonSelector },
      include: {
        user: { select: userSelector },
        manga: { select: mangaSelector }
      }
    }
  ],
  [
    'comment',
    {
      select: { ...commentSelector, ...commonSelector },
      include: {
        user: { select: userSelector },
        reactions: { select: { ...reactionSelector, ...commonSelector } }
      }
    }
  ],
  [
    'reaction',
    {
      select: {
        ...reactionSelector,
        ...commonSelector
      },
      include: {
        user: { select: userSelector },
        comment: { select: commentSelector }
      }
    }
  ],
  [
    'permission',
    {
      select: { ...permissionSelector, ...commonSelector },
      include: {
        permissionRoles: {
          select: {
            role: { select: roleSelector }
          },
          refine: (data: IPermission) => ({
            ...data,
            roles: data.permissionRoles.map((el: IPermissionRole) => el.role)
          })
        }
      }
    }
  ],
  [
    'role',
    {
      select: { ...roleSelector, ...commonSelector },
      include: {
        permissionRoles: {
          select: { permission: { select: roleSelector } },
          refine: (data: IRole) => ({
            ...data,
            permissions: data.permissionRoles.map(
              (el: IPermissionRole) => el.permission
            )
          })
        }
      }
    }
  ]
])
