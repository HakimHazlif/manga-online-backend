import {
  commonSortingParams,
  SortByParams
} from '../../../common/sorting.params'

export class SortUserParams extends SortByParams {
  username?: string

  email?: string

  status?: string

  lastLogin?: Date
}

export const userSortingParams = [
  'username',
  'email',
  'status',
  'lastLogin',
  ...commonSortingParams
]
