import { FindMangaParams } from '../dto/find-manga.params'
import { WhereCondition } from '../../../core/ports/RepositoryOptions'
import { IManga } from '../manga.interface'
import { addRange } from '../../../utils/buildWhere'

export function transformMangaFilter(
  params: FindMangaParams,
  where: WhereCondition<IManga>
): WhereCondition<IManga> {
  addRange(params, where, {
    main: 'releaseDate',
    greatThan: 'releaseAfter',
    lessThan: 'releaseBefore'
  })

  return where
}
