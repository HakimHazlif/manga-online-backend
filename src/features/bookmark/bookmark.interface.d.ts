export interface IBookmark {
  id: string

  userId: string

  status: BookmarkStatus

  createdAt: Date

  updatedAt: Date

  user: IUser
}
