import { BaseFilterParams } from '../../common/filter.params'
import { IBaseRepository } from '../ports/BaseRepository'
import { ObjectLiteral } from '../ports/Objectliteral'
import { OrmModule } from '../ports/OrmModule'
import { SelectConfig } from '../ports/RepositoryOptions'
import { BaseService } from './base.service'

export abstract class UserInteractionService<
  TEntity extends ObjectLiteral
> extends BaseService<TEntity> {
  constructor(
    protected readonly repository: IBaseRepository<TEntity>,
    protected readonly defaultModelSelection: SelectConfig<TEntity>,
    public table: string,
    protected ormModule: OrmModule
  ) {
    super(repository, defaultModelSelection, table)
  }

  // TODO: remove this unused method after
  async getInteractionCount(
    id: number,
    type: 'bookmarks' | 'favorites' | 'ratings',
    category: 'manga' | 'chapters'
  ): Promise<number> {
    let whereClause = 'WHERE intration.manga_id = ?'
    let sqlQuery = `
      SELECT COUNT(intration.id) count FROM bookmarks intration
      `

    switch (category) {
      case 'chapters':
        whereClause = 'WHERE intration.chapter_id = ?'
        break
      case 'manga':
      default:
        whereClause = 'WHERE intration.manga_id = ?'
        break
    }

    switch (type) {
      case 'bookmarks':
        sqlQuery = 'SELECT COUNT(intration.id) count FROM bookmarks intration'
        break
      case 'favorites':
        sqlQuery = 'SELECT COUNT(intration.id) count FROM favorites intration'
        break
      case 'ratings':
        sqlQuery = 'SELECT COUNT(intration.id) count FROM ratings intration'
        whereClause = 'WHERE intration.manga_id = ?'
        break
    }

    const finalSqlQuery = sqlQuery + ' ' + whereClause

    const result = await this.ormModule.sqlQuery(finalSqlQuery, [id])

    return result?.count || 0
  }
}

/*
SELECT COUNT(intration.id) count FROM bookmarks intration
WHERE intration.manga_id = ?
*/
