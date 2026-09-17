import { IManga } from '../../manga/manga.interface'

export interface IComment<FEntity, FReaction, FImage> {
  id: string

  content: string

  parentId: string

  referenceId: string

  status: CommentStatus

  userId: string

  createdAt: Date

  updatedAt: Date

  user: IUser

  reference: IEntity

  parent?: IComment<FEntity, FReaction, FImage>

  replies: IComment<FEntity, FReaction, FImage>[]

  reactions: FReaction[]

  images: FImage[]
}
