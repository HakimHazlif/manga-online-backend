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
