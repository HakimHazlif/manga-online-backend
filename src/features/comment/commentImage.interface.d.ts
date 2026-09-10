export interface ICommentImage {
  id: string

  commentId: string

  imageUrl: string

  createdAt: Date

  updatedAt: Date

  comment: IComment
}
