export interface ICommentImage {
  id: string

  commentId: string

  imageUrl: string

  createdAt: Date

  updatedAt: Date

  comment: IComment
}

export interface TCommentImage {
  id: string

  commentId: string

  imageUrl: string

  createdAt: Date

  updatedAt: Date

  comment: TComment
}
