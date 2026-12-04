export type Primitive =
  string | number | bigint | Date | symbol | null | undefined | boolean

export interface LiteralObject {
  [key: string]:
    Primitive | Array<Primitive> | Array<LiteralObject> | LiteralObject
}

export interface OrderConfig {
  [key: string]: 'asc' | 'desc'
}

export interface AggregateResult {
  [key: string]: Primitive
}
