import { IComment } from '../comment.interface'
import { IChapter } from '../../chapter/chapter.interface'
import { IChapterReaction } from './chapterReaction.interface'
import { IChapterCommentImage } from './chapterCommentImage.interface'

export interface IChapterComment
  extends IComment<IChapter, IChapterReaction, IChapterCommentImage> {}
