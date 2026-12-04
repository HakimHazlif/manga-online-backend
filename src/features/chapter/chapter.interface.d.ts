import { IBookmark } from '../bookmark/bookmark.interface'
import { IFavorite } from '../favorite/favorite.interface'
import { IManga } from '../manga/manga.interface'
import { IUser } from '../user/user.interface'
import { IPage } from './page/page.interface'

export interface IChapter {
  id: string

  slug: string

  name: string | null

  number: number

  volume: number | null

  views: number

  mangaId: string

  userId: string

  createdAt: Date

  updatedAt: Date

  manga: IManga

  user: IUser

  pages: IPage[]

  bookmarks: IBookmark[]

  favorites: IFavorite[]
}
