import { commonSortingParams } from '../../../common/sorting.params'
import { FindAuthorParams } from './find-author.params'

export class SortAuthorParams extends FindAuthorParams {}

export const authorSortingParams = ['name', ...commonSortingParams]
