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

export interface TComment {
  id: string

  content: string

  commentableType: CommentableTypes

  commentableId: string

  status: CommentStatus

  userId: string

  createdAt: Date

  updatedAt: Date

  user: TUser

  reactions: TReaction[]

  images: TCommentImage[]
}
