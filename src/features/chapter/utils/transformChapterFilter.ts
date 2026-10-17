import { WhereCondition } from '../../../core/ports/RepositoryOptions'
import { addRange } from '../../../utils/buildWhere'
import { IChapter } from '../chapter.interface'
import { FindChapterParams } from '../dto/find-chapter.params'

export function transformChapterFilter(
  params: FindChapterParams,
  where: WhereCondition<IChapter>
): WhereCondition<IChapter> {
  addRange(params, where, {
    main: 'views',
    greatThan: 'viewsMin',
    lessThan: 'viewsMax',
    inclusive: true
  })

  return where
}
