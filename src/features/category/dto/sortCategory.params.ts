import {
  commonSortingParams,
  SortByParams
} from '../../../common/sorting.params'

export class SortCategoryParams extends SortByParams {
  name?: string
  slug?: string
}

export const categorySotringParams = ['name', 'slug', ...commonSortingParams]
