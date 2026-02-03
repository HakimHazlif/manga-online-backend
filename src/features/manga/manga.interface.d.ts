export interface IManga {
  id: number

  name: string

  slug: string

  statusId: number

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

  typeId: number | null

  userId: number

  createdAt: Date

  updatedAt: Date

  authors: IAuthor[]

  categories: ICategory[]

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
