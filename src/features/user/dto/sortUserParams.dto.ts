import {
  commonSortingParams,
  SortByParams
} from '../../../common/sorting.params'

export class SortUserParams extends SortByParams {
  username?: string

  email?: string
}

export const userSortingParams = ['username', 'email', ...commonSortingParams]
