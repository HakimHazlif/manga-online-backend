export interface IBookmark {
  id: number

  userId: number

  mangaId: number | null

  chapterId: number | null

  status: BookmarkStatus

  createdAt: Date

  updatedAt: Date

  user: IUser

  manga: IManga

  chapter: IChapter
}
export interface TBookmark {
  id: string

  userId: string

  mangaId: string | null

  chapterId: string | null

  status: BookmarkStatus

  createdAt: Date

  updatedAt: Date

  user: TUser

  manga: TManga

  chapter: TChapter
}
