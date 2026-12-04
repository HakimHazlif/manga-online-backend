import { IChapter } from '../../chapter/chapter.interface'
import { IFavorite } from '../favorite.interface'

export interface IChapterFavorite extends IFavorite {
  chapterId: string
  chapter: IChapter
}
