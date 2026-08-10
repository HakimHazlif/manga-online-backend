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
export interface TFavorite {
  id: string

  userId: string

  mangaId: string | null

  chapterId: string | null

  createdAt: Date

  updatedAt: Date

  user: TUser

  manga: TManga

  chapter: TChapter | null
}
