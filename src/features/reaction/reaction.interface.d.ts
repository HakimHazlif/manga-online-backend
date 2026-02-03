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
