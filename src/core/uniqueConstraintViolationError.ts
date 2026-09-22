/**
 * ORM-agnostic — every adapter (Prisma, TypeORM, ...) should translate
 * its own unique-constraint violation into this, so service-layer code
 * never needs to know which ORM is underneath. Same principle as
 * AffectedRowsResult and every other port type in core/ports.
 */
export class UniqueConstraintViolationError extends Error {
  constructor(public readonly fields: string[]) {
    super(`Unique constraint violated on: ${fields.join(', ')}`)
    this.name = 'UniqueConstraintViolationError'
  }
}
