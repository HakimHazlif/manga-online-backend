export interface IComment {
  id: number

  content: string

  commentableType: CommentableTypes

  commentableId: number

  status: CommentStatus

  userId: number

  createdAt: Date

  updatedAt: Date

  user: IUser

  reactions: IReaction[]

  images: ICommentImage[]
}
