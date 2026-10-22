import { ICategory } from '../category/category.interface'

export interface IManga {
  id: string

  name: string

  slug: string

  statusId: string

  author: string | null

  otherNames: string | null

  releaseDate: string | null

  summary: string | null

  cover: boolean | null

  hot: boolean | null

  caution: boolean

  views: number | null

  bulkStatus: string | null

  artist: string | null

  typeId: string | null

  userId: string

  createdAt: Date

  updatedAt: Date

  authors: IAuthor[]

  categories: ICategory[] // it is handled by selector

  chapters: IChapter[]

  status: IStatus

  type: IComictype

  user: IUser

  bookmarks: IBookmark[]

  favorites: IFavorite[]

  ratings: IRating[]
}

export type MangaStatics = {
  rating: {
    ratingScore: number
    ratingsCount: number
  }
  bookmarksCount: number
  favoritesCount: number
}
