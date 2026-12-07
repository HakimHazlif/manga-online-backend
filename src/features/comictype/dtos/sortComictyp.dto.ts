import {
  commonSortingParams,
  SortByParams
} from '../../../common/sorting.params'

export class SortComictypeParams extends SortByParams {
  label?: string
}

export const comictypeSortingParams = ['label', ...commonSortingParams]
