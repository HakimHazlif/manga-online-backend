import { SelectConfig } from '../../core/ports/RepositoryOptions'

interface LiteralObject {
  [key: string]: any
}

interface OrderConfig {
  [key: string]: 'asc' | 'desc'
}

export interface PrismaFindArgs {
  where?: LiteralObject
  select?: SelectConfig | null
  omit?: SelectConfig | null
  include?: SelectConfig | null
  orderBy?: OrderConfig | OrderConfig[]
  skip?: number
  take?: number
}

export interface PrismaCreateArgs {
  select?: SelectConfig | null
  include?: SelectConfig | null
  omit?: SelectConfig | null
  data: LiteralObject | null
}

export interface PrismaUpdateArgs {
  select?: SelectConfig | null
  include?: SelectConfig | null
  omit?: SelectConfig | null
  data: LiteralObject
  where: LiteralObject
}

export interface PrismaDeleteArgs {
  select?: SelectConfig | null
  include?: SelectConfig | null
  omit?: SelectConfig | null
  where: LiteralObject
}

export interface PrismaCountArgs {
  where: LiteralObject
  select?: SelectConfig | null
}
