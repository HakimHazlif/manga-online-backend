export interface ICommentImage {
  id: number

  commentId: number

  imageUrl: string

  createdAt: Date

  updatedAt: Date

  comment: IComment
}
