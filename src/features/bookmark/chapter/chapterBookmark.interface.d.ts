import { IChapter } from '../../chapter/chapter.interface'
import { IBookmark } from '../bookmark.interface'

export interface IChapterBookmark extends IBookmark {
  chapterId: string
  chapter: IChapter
}
