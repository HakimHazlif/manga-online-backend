export interface IComment<M, R, I> {
  id: string

  content: string

  parentId: string

  referenceId: string

  status: CommentStatus

  userId: string

  createdAt: Date

  updatedAt: Date

  user: IUser

  reference: M

  parent?: IComment<M, R, I>

  replies: IComment<M, R, I>[]

  reactions: R[]

  images: I[]
}
