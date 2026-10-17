import { SortByParams } from '../../../common/sorting.params'

export class SortChapterParams extends SortByParams {
  slug?: string
  name?: string
  number?: number
  volume?: string
  views?: number
}
