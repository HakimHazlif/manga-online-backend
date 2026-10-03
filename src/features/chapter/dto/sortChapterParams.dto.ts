import { SortByParams } from '../../../common/sorting.params'

export class SortChapterParams extends SortByParams {
  slug?: string
  name?: string
  number?: string
  volume?: string
  views?: number
}
