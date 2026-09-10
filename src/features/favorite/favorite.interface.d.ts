export interface IFavorite {
  id: string

  userId: string

  mangaId: string | null

  chapterId: string | null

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
