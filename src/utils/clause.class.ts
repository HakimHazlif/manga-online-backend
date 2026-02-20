export interface ClauseBuilder {
  giveWhereClause(): {
    andWhere: string
    value: {
      [key: string]: string | string[] | null
    }
  }
}

export class InClause implements ClauseBuilder {
  constructor(
    private readonly alias: string,
    private readonly column: string,
    private readonly value: string
  ) {}

  giveWhereClause(): { andWhere: string; value: { [key: string]: string[] } } {
    return {
      andWhere: `${this.alias}.${this.column} IN (:...${this.column})`,
      value: {
        [this.column]: this.value.split(',')
      }
    }
  }
}

export class LikeClause implements ClauseBuilder {
  constructor(
    private readonly alias: string,
    private readonly column: string,
    private readonly value: string
  ) {}

  giveWhereClause(): { andWhere: string; value: { [key: string]: string } } {
    return {
      andWhere: `${this.alias}.${this.column} LIKE (:${this.column})`,
      value: {
        [this.column]: `%${this.value}%`
      }
    }
  }
}

export class WhereClause implements ClauseBuilder {
  constructor(
    private readonly alias: string,
    private readonly column: string,
    private readonly key: string,
    private readonly value: string,
    private readonly operation: string
  ) {}

  giveWhereClause(): {
    andWhere: string
    value: { [key: string]: string | null }
  } {
    if (!this.value && this.operation === '!=')
      return {
        andWhere: `${this.alias}.${this.column} IS NOT NULL`,
        value: {
          [this.key]: this.value
        }
      }
    else if (!this.value && this.operation === '=')
      return {
        andWhere: `${this.alias}.${this.column} IS NULL`,
        value: {
          [this.key]: this.value
        }
      }

    return {
      andWhere: `${this.alias}.${this.column} ${this.operation} (:${this.key})`,
      value: {
        [this.key]: this.value
      }
    }
  }
}

export class SearchClause implements ClauseBuilder {
  constructor(
    private readonly alias: 'manga' | 'chapter',
    private readonly value: string
  ) {}

  giveWhereClause(): { andWhere: string; value: { [key: string]: string } } {
    return {
      andWhere: `${this.alias}.name LIKE :search ${
        this.alias === 'manga' ? `OR ${this.alias}.otherNames LIKE :search` : ''
      }`,
      value: {
        search: `%${this.value}%`
      }
    }
  }
}
