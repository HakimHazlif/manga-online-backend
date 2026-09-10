export interface IBookmark {
  id: string

  userId: string

  mangaId: string | null

  chapterId: string | null

  status: BookmarkStatus

  createdAt: Date

  updatedAt: Date

  user: IUser

  manga: IManga

  chapter: IChapter
}
