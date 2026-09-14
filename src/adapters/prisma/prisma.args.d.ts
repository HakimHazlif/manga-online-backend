import {
  MangaCountAggregateInputType,
  MangaScalarFieldEnum,
  MangaScalarWhereWithAggregatesInput
} from '../../../prisma/generated/prisma/internal/prismaNamespace'
import { SelectConfig } from '../../core/ports/RepositoryOptions'

type Primitive =
  | string
  | number
  | bigint
  | Date
  | symbol
  | null
  | undefined
  | boolean

interface LiteralObject {
  [key: string]:
    | Primitive
    | Array<Primitive>
    | Array<LiteralObject>
    | LiteralObject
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
  data: LiteralObject | LiteralObject[] | null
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
  where?: LiteralObject
  select?: SelectConfig | null
}

export interface PrismaGroupByArgs {
  where?: LiteralObject
  orderBy?: OrderConfig | OrderConfig[]
  by: string | string[]
  having?: LiteralObject
  take?: number
  skip?: number
  _count?: (LiteralObject & { _all?: true }) | true
  _avg?: LiteralObject | true
  _sum?: LiteralObject | true
  _min?: LiteralObject | true
  _max?: LiteralObject | true
}

export interface AggregateResult {
  [key: string]: Primitive
}
