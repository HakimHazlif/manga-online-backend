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
        ...common
      },
      relations: {
        categories: {
          select: { category: { select: categorySelector } },
          refine: (data: IManga) => ({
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
          refine: (data: ICategory) => ({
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
      select: { ...roleSelector, ...common },
      relations: {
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
