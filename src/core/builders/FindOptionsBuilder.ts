import {
  FindOptions,
  OrderConfig,
  RelationConfig,
  SelectConfig,
  WhereCondition
} from '../ports/RepositoryOptions'

export class FindOptionsBuilder<T> {
  private options: FindOptions<T> = {}

  private constructor() {}

  where(conditions: WhereCondition<T> | WhereCondition<T>[]): this {
    this.options.where = conditions
    return this
  }

  andWhere(condition: WhereCondition<T>): this {
    if (!this.options.where) {
      this.options.where = condition
    } else if (Array.isArray(this.options.where)) {
      this.options.where = {
        AND: [
          {
            OR: this.options.where
          },
          condition
        ]
      }
    } else {
      this.options.where = {
        ...this.options.where,
        ...condition
      }
    }

    return this
  }

  orWhere(condition: WhereCondition<T>): this {
    if (!this.options.where) {
      this.options.where = condition
    } else if (Array.isArray(this.options.where)) {
      this.options.where.push(condition)
    } else {
      this.options.where = [this.options.where, condition]
    }

    return this
  }

  select(fields: SelectConfig<T>): this {
    this.options.select = fields
    return this
  }

  addSelect(fields: SelectConfig<T>): this {
    if (!this.options.select) {
      this.options.select = fields
    } else {
      this.options.select = { ...this.options.select, ...fields }
    }

    return this
  }

  relations(relations: RelationConfig<T>): this {
    this.options.relations = relations
    return this
  }

  addRelation<K extends keyof RelationConfig<T>>(
    relationName: K,
    config?: RelationConfig<T>[K]
  ): this {
    if (!this.options.relations) {
      this.options.relations = {}
    }

    this.options.relations[relationName] = config ?? true
    return this
  }

  orderBy(order: OrderConfig<T>): this {
    this.options.orderBy = order

    return this
  }

  addOrderBy<K extends keyof OrderConfig<T>>(
    field: K,
    direction: 'ASC' | 'DESC'
  ): this {
    if (!this.options.orderBy) {
      this.options.orderBy = {}
    }

    this.options.orderBy[field] = direction

    return this
  }

  skip(count: number): this {
    this.options.skip = count
    return this
  }

  take(count: number): this {
    this.options.take = count
    return this
  }

  build(): FindOptions<T> {
    return { ...this.options }
  }

  reset(): this {
    this.options = {}
    return this
  }

  static create<T>(): FindOptionsBuilder<T> {
    return new FindOptionsBuilder()
  }
}

/*
typeOrm
{
  where: {
    firstName: '...',
    lastName: '...'
    projects: { // this is rational property
      name: '...'
    }
  },
  where: [
    {
      firstName: 'Mike',
    },
    {
      firstName: 'John',
    },
  ],
  select: {
    firstName: true,
    lastName: true,
    projects: {
      id: true,
      name: true,
    },
    students: {
      id: true,
    }
    user: {
      id: true,
      firstName: true,
      lastName: true,
    }
  }
  rationals: {
    project: true
    students: {
      user: true // LEFT JOIN "user" ON "user"."id" = "students"."userId"
    }
  },
  order: {
    name: 'ASC',
    id: 'DESC',
  },
  skip: 5
  take: 10,
}

*/

/* 
prisma

{
  where: {
    firstName: '...',
    lastName: '...',
    projects: {
      // some here means that just take some of rows that meet the condition. (some here takes place of where property)
      some: { 
        name: '...'
      }
    }
  },
  where: {
    OR: [
      {
        firstName: 'Mike',
      },
      {
        firstName: 'John',
      },
    ],
  }
  select: {
    firstName: true,
    lastName: true,
    projects: {
      select: {
        id: true,
        name: true,
      }
    },
  },
  include: {
    project: true,
    projects: {
      where: {
        name: '...'
      }
    }
  },
  orderBy: {
    name: 'asc',
    id: 'desc'
  },
  take: 10,
  skip: 5
}

*/

/*
drizzle

{
  where: {
   firstName: '...',
    lastName: '...',
    projects: {
      name: '...'
    }
  },
  columns: {
    firstName: true,
    lastName: true,
  },
  with: {
    project: true,
    projects: {
      where: {
        name: '...'
      }
      columns: {
        id: true,
        name: true,
      }
    },
    students: {
      with: {
        user: true 
      }
    }
  },
  limit: 10,
  offset: 5
}

*/
