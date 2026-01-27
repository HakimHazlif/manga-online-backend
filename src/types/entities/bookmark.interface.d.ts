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
