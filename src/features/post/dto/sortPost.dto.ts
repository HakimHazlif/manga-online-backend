import {
  commonSortingParams,
  SortByParams
} from '../../../common/sorting.params'

export class SortPostParams extends SortByParams {
  title?: string

  slug?: string
}

export const postSortingParams = ['title', 'slug', ...commonSortingParams]
