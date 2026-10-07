import {
  DeepPartial,
  FindManyOptions,
  FindOneOptions,
  FindOptionsWhere
} from 'typeorm'
import {
  FindOptions,
  IncludeConfig,
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { OperatorConverter } from './OperatorConverter'

type RelationEntry = {
  where?: unknown
  select?: unknown
  include?: unknown
  orderBy?: unknown
}

function isRelationEntry(value: unknown): value is RelationEntry {
  return typeof value === 'object' && value !== null
}

export class FindOptionsTranslator {
  private static operatorConverter = new OperatorConverter()

  static translateToFindMany<T>(options: FindOptions<T>): FindManyOptions<T> {
    const findOptions: FindManyOptions<T> = {}

    if (options.where !== undefined) {
      findOptions.where = this.translateWhere(options.where) as any
    }

    if (options.select) {
      findOptions.select = this.translateSelect(options.select) as any
    }

    if (options.include) {
      const { include, includeSelects } = this.translateRelations(
        options.include
      )

      findOptions.relations = include as any

      if (includeSelects && Object.keys(includeSelects).length > 0) {
        findOptions.select = {
          ...(findOptions.select as any),
          ...includeSelects
        } as any
      }
    }

    if (options.orderBy) {
      findOptions.order = options.orderBy as any
    }

    if (options.skip !== undefined) {
      findOptions.skip = options.skip
    }

    if (options.take !== undefined) {
      findOptions.take = options.take
    }

    return findOptions
  }

  static translateToFindOne<T>(options: FindOptions<T>): FindOneOptions<T> {
    const findManyOptions = this.translateToFindMany<T>(options)

    const { skip, take, ...findOneOptions } = findManyOptions as any

    return findOneOptions
  }

  static translateToFindOptionsWhere<T>(
    options: WhereCondition<T> | WhereCondition<T>[]
  ): FindOptionsWhere<T> {
    return this.translateWhere(options) as any
  }

  static translateForDeepPartial<T>(
    data: Partial<T> | Partial<T>[]
  ): DeepPartial<T> | DeepPartial<T>[] {
    if (Array.isArray(data)) {
      return data.map((item) => this.translateSingleEntity(item))
    }

    return this.translateSingleEntity(data)
  }

  private static translateSingleEntity<T>(data: Partial<T>): DeepPartial<T> {
    return this.operatorConverter.convertDeepPartial(data)
  }

  private static translateWhere<T>(
    where: WhereCondition<T> | WhereCondition<T>[]
  ): any {
    if (Array.isArray(where)) {
      return where.map((w) => this.translateWhereCondition(w))
    }

    return this.translateWhereCondition(where)
  }

  /*
  input:
  {
    OR: [
      { role: 'admin' },
      {
        AND: [
          { role: 'moderator' },
          { experience: { gte: 5 } }
        ]
      }
    ]
  }

  output:
  {
    where: [
      { role: 'admin' },
      {
        role: 'moderator',
        experience: GreatThanOrEqual(5)
      }
    ]
  }

  */

  private static translateWhereCondition<T>(condition: WhereCondition<T>): any {
    const result: any = {}

    for (const [key, value] of Object.entries(condition)) {
      if (key === 'AND' && Array.isArray(value)) {
        const merged: any = {}

        for (const cond of value) {
          Object.assign(merged, this.translateWhereCondition(cond))
        }
        Object.assign(result, merged)
      } else if (key === 'OR' && Array.isArray(value)) {
        // regardless of other result properties, return only the OR as array
        return value.map((v) => this.translateWhereCondition(v))
      } else if (this.operatorConverter.hasOperators(value)) {
        result[key] = this.operatorConverter.convertObject(value)
      } else if (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
      ) {
        result[key] = this.translateWhereCondition(value)
      } else {
        result[key] = value
      }
    }
    return result
  }

  /*
  {
    id: true,
    firstName: true,
    profile: {
      bio: true,
      avatar: true
    }
  }

  output:
  {
    select: {
      id: true,
      firstName: true,
      profile: {
        bio: true,
        avatar: true
      }
    }
  }
  
  */

  private static translateSelect<T>(select: SelectConfig<T>): any {
    const result: any = {}

    for (const [key, value] of Object.entries(select)) {
      if (typeof value === 'boolean') {
        result[key] = value
      } else if (typeof value === 'object' && value !== null) {
        result[key] = this.translateSelect<T>(value)
      }
    }

    return result
  }

  /*

  {
    posts: {
      where: { published: true },
      select: {
        id: true,
        title: true
      },
      include: {
        comments: {
          where: { approved: true }
        }
      }
    },
    followers: true
  }

  output:
  {
    include: ['posts', 'posts.comments', 'followers']
    select: {
      posts: {
        id: true,
        title: true
      }
    }
  }

  */

  private static translateRelations<T>(include: IncludeConfig<T>): {
    include: string[] | Record<string, any>
    includeSelects?: any
  } {
    const includePaths: string[] = []
    const includeSelects: any = {}

    this.extactRelationPaths(include, includePaths, includeSelects, '')

    return {
      include: includePaths,
      includeSelects:
        Object.keys(includeSelects).length > 0 ? includeSelects : undefined
    }
  }

  private static extactRelationPaths<T>(
    include: IncludeConfig<T>,
    paths: string[],
    selects: any,
    prefix: string
  ): void {
    for (const [key, value] of Object.entries(include)) {
      const currentPath = prefix ? `${prefix}.${key}` : key

      if (value === true) {
        paths.push(currentPath)
      } else if (isRelationEntry(value)) {
        paths.push(currentPath)

        if (value.select) {
          selects[key] = this.translateSelect<T>(value.select)
        }

        if (value.include) {
          this.extactRelationPaths<T>(
            value.include,
            paths,
            selects,
            currentPath
          )
        }
      }
    }
  }
}
