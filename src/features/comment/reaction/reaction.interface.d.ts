import { IUser } from '../../user/user.interface'

export interface IReaction<C> {
  id: string

  userId: string

  commentId: string

  reactionType: ReactionTypes

  createdAt: Date

  updatedAt: Date

  user: IUser

  comment: C
}
