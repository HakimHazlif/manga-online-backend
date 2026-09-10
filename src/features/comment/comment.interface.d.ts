export interface IComment {
  id: string

  content: string

  commentableType: CommentableTypes

  commentableId: string

  status: CommentStatus

  userId: string

  createdAt: Date

  updatedAt: Date

  user: IUser

  reactions: IReaction[]

  images: ICommentImage[]
}
