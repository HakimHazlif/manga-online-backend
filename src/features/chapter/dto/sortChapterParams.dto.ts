import {
  commonSortingParams,
  SortByParams
} from '../../../common/sorting.params'
import { IChapter } from '../chapter.interface'

export class SortChapterParams extends SortByParams {
  slug?: string
  name?: string
  number?: number
  volume?: string
  views?: number
}

export const chapterSortingParams = [
  'slug',
  'name',
  'number',
  'volume',
  'views',
  ...commonSortingParams
]
