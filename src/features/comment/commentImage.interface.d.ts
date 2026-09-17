import { IChapterCommentImage } from './chapter/chapterCommentImage.interface'
import { IMangaCommentImage } from './manga/mangaCommentImage.interface'
import { IPostCommentImage } from './post/postCommentImage.interface'

export interface ICommentImage<FComment> {
  id: string

  commentId: string

  imageUrl: string

  createdAt: Date

  updatedAt: Date

  comment: FComment
}
