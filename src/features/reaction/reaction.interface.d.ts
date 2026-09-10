export interface IReaction {
  id: string

  userId: string

  commentId: string

  reactionType: ReactionTypes

  createdAt: Date

  updatedAt: Date

  user: IUser

  comment: IComment
}
