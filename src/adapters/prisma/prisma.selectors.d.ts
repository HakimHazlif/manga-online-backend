/**
 * Types matching the shape of `prismaSelectors` (the Map you built).
 * Apply `PrismaSelectorsMap` as that file's declared type so it gets
 * checked, and so the Converter/Adapter can consume it safely.
 */

/** A raw Prisma `select` object — recursive, so nested relations can carry their own select. */
export type PrismaSelectShape = Record<string, any>

export interface RelationSelectorConfig {
  /**
   * The exact Prisma `select` shape to use for this relation — this is
   * the centrally-defined, "correct" shape (e.g. `{ category: categorySelector }`
   * for a join-table relation), NOT something derived generically from a
   * caller's `{ categories: true }`.
   */
  select: PrismaSelectShape

  /**
   * Post-query reshape, run on each returned row AFTER the Prisma query
   * completes (the Converter never sees actual data, so this can't live
   * there — the Repository Adapter applies it once results come back).
   * Receives the full parent row (raw Prisma shape), returns the row in
   * the shape the rest of the app expects (e.g. flattening a join-table
   * array down to the related entity array).
   */
  refine?: (data: any) => any
}

export interface ModelSelectorConfig {
  /** This model's own canonical field selection — used when THIS model is embedded as a relation of another model. */
  select: PrismaSelectShape

  /** Keyed by the relation name as it appears in the generic `RelationConfig` the service layer passes (e.g. `'categories'`). */
  relations: Record<string, RelationSelectorConfig>
}

export type PrismaSelectorsMap = Map<string, ModelSelectorConfig>
