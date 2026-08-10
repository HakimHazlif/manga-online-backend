import { IBookmark } from '../bookmark/bookmark.interface'
import { IFavorite } from '../favorite/favorite.interface'
import { IManga } from '../manga/manga.interface'
import { IUser } from '../user/user.interface'
import { IPage } from './page/page.interface'

export interface IChapter {
  id: number

  slug: string | null

  name: string | null

  number: string

  volume: number | null

  views: number | null

  mangaId: number

  userId: number

  createdAt: Date

  updatedAt: Date

  manga: IManga

  user: IUser

  pages: IPage[]

  bookmarks: IBookmark[]

  favorites: IFavorite[]
}
export interface TChapter {
  id: string

  slug: string | null

  name: string | null

  number: string

  volume: number | null

  views: number | null

  mangaId: string

  userId: string

  createdAt: Date

  updatedAt: Date

  manga: TManga

  user: TUser

  pages: TPage[]

  bookmarks: TBookmark[]

  favorites: TFavorite[]
}
