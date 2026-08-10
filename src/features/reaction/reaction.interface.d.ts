export interface IReaction {
  id: number

  userId: number

  commentId: number

  reactionType: ReactionTypes

  createdAt: Date

  updatedAt: Date

  user: IUser

  comment: IComment
}
export interface TReaction {
  id: string

  userId: string

  commentId: string

  reactionType: ReactionTypes

  createdAt: Date

  updatedAt: Date

  user: TUser

  comment: TComment
}
