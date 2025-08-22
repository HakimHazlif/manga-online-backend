export interface clauseBuilder {
  giveWhereClause(): {
    andWhere: string
    value: {
      [key: string]: string | string[]
    }
  }
}

export class InClause implements clauseBuilder {
  constructor(
    private readonly table: string,
    private readonly column: string,
    private readonly value: string
  ) {}

  giveWhereClause(): { andWhere: string; value: { [key: string]: string[] } } {
    return {
      andWhere: `${this.table}.${this.column} IN (:...${this.column})`,
      value: {
        [this.column]: this.value.split(',')
      }
    }
  }
}

export class LikeClause implements clauseBuilder {
  constructor(
    private readonly table: string,
    private readonly column: string,
    private readonly value: string
  ) {}

  giveWhereClause(): { andWhere: string; value: { [key: string]: string } } {
    return {
      andWhere: `${this.table}.${this.column} LIKE (:${this.column})`,
      value: {
        [this.column]: `%${this.value}%`
      }
    }
  }
}

export class WhereClause implements clauseBuilder {
  constructor(
    private readonly table: string,
    private readonly column: string,
    private readonly key: string,
    private readonly value: string,
    private readonly operation: string
  ) {}

  giveWhereClause(): { andWhere: string; value: { [key: string]: string } } {
    return {
      andWhere: `${this.table}.${this.column} ${this.operation} (:${this.key})`,
      value: {
        [this.key]: this.value
      }
    }
  }
}

export class SearchClause implements clauseBuilder {
  constructor(
    private readonly table: 'manga' | 'chapter',
    private readonly value: string
  ) {}

  giveWhereClause(): { andWhere: string; value: { [key: string]: string } } {
    return {
      andWhere: `${this.table}.name LIKE :search ${
        this.table === 'manga' ? `OR ${this.table}.otherNames LIKE :search` : ''
      }`,
      value: {
        search: `%${this.value}%`
      }
    }
  }
}
