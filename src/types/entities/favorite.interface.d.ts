export interface IFavorite {
  id: number

  userId: number

  mangaId: number | null

  chapterId: number | null

  createdAt: Date

  updatedAt: Date

  user: IUser

  manga: IManga

  chapter: IChapter | null
}
