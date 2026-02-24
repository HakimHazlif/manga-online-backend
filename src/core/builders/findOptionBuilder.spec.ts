// core/query/FindOptionsBuilder.spec.ts
import { Op } from '../constants/Operators'
import { FindOptionsBuilder } from './FindOptionsBuilder'

describe('FindOptionsBuilder', () => {
  let builder: FindOptionsBuilder

  beforeEach(() => {
    builder = FindOptionsBuilder.create()
  })

  describe('where', () => {
    it('should set where condition', () => {
      const result = builder.where({ id: 1 }).build()
      expect(result.where).toEqual({ id: 1 })
    })

    it('should set where as array of conditions', () => {
      const result = builder.where([{ id: 1 }, { id: 2 }]).build()
      expect(result.where).toEqual([{ id: 1 }, { id: 2 }])
    })

    it('should override previous where', () => {
      const result = builder.where({ id: 1 }).where({ id: 2 }).build()
      expect(result.where).toEqual({ id: 2 })
    })
  })

  describe('andWhere', () => {
    it('should set where when no previous condition exists', () => {
      const result = builder.andWhere({ id: 1 }).build()
      expect(result.where).toEqual({ id: 1 })
    })

    it('should merge when previous where is an object', () => {
      const result = builder
        .where({ title: 'one' })
        .andWhere({ author: 'sama' })
        .build()

      expect(result.where).toEqual({ title: 'one', author: 'sama' })
    })

    it('should wrap array where in AND/OR structure', () => {
      const result = builder
        .where([{ id: 1 }, { id: 2 }])
        .andWhere({ title: 'one' })
        .build()

      expect(result.where).toEqual({
        AND: [{ OR: [{ id: 1 }, { id: 2 }] }, { title: 'one' }]
      })
    })
  })

  describe('orWhere', () => {
    it('should set where when no previous condition exists', () => {
      const result = builder.orWhere({ id: 1 }).build()
      expect(result.where).toEqual({ id: 1 })
    })

    it('should convert object where to array', () => {
      const result = builder.where({ id: 1 }).orWhere({ id: 2 }).build()

      expect(result.where).toEqual([{ id: 1 }, { id: 2 }])
    })

    it('should push to existing array where', () => {
      const result = builder
        .where([{ id: 1 }, { id: 2 }])
        .orWhere({ id: 3 })
        .build()

      expect(result.where).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }])
    })
  })

  describe('select', () => {
    it('should set select fields', () => {
      const result = builder.select({ id: true, title: true }).build()
      expect(result.select).toEqual({ id: true, title: true })
    })

    it('should override previous select', () => {
      const result = builder
        .select({ id: true })
        .select({ title: true })
        .build()

      expect(result.select).toEqual({ title: true })
    })
  })

  describe('addSelect', () => {
    it('should set select when none exists', () => {
      const result = builder.addSelect({ id: true }).build()
      expect(result.select).toEqual({ id: true })
    })

    it('should merge with existing select', () => {
      const result = builder
        .select({ id: true })
        .addSelect({ title: true })
        .build()

      expect(result.select).toEqual({ id: true, title: true })
    })
  })

  describe('relations', () => {
    it('should set relations', () => {
      const result = builder.relations({ author: true, category: true }).build()
      expect(result.relations).toEqual({ author: true, category: true })
    })
  })

  describe('addRelation', () => {
    it('should set relation when none exists', () => {
      const result = builder.addRelation('author').build()
      expect(result.relations).toEqual({ author: true })
    })

    it('should add to existing relations', () => {
      const result = builder
        .relations({ author: true })
        .addRelation('category')
        .build()

      expect(result.relations).toEqual({ author: true, category: true })
    })

    it('should set relation with custom config', () => {
      const result = builder
        .addRelation('author', { select: { id: true } } as any)
        .build()
      expect(result.relations).toEqual({ author: { select: { id: true } } })
    })
  })

  describe('orderBy', () => {
    it('should set order', () => {
      const result = builder.orderBy({ title: 'ASC' }).build()
      expect(result.orderBy).toEqual({ title: 'ASC' })
    })

    it('should override previous order', () => {
      const result = builder
        .orderBy({ title: 'ASC' })
        .orderBy({ createdAt: 'DESC' })
        .build()

      expect(result.orderBy).toEqual({ createdAt: 'DESC' })
    })
  })

  describe('addOrderBy', () => {
    it('should set order when none exists', () => {
      const result = builder.addOrderBy('title', 'ASC').build()
      expect(result.orderBy).toEqual({ title: 'ASC' })
    })

    it('should add to existing order', () => {
      const result = builder
        .orderBy({ title: 'ASC' })
        .addOrderBy('createdAt', 'DESC')
        .build()

      expect(result.orderBy).toEqual({ title: 'ASC', createdAt: 'DESC' })
    })
  })

  describe('skip and take', () => {
    it('should set skip', () => {
      const result = builder.skip(10).build()
      expect(result.skip).toBe(10)
    })

    it('should set take', () => {
      const result = builder.take(20).build()
      expect(result.take).toBe(20)
    })

    it('should set both skip and take', () => {
      const result = builder.skip(10).take(20).build()
      expect(result.skip).toBe(10)
      expect(result.take).toBe(20)
    })
  })

  describe('build', () => {
    it('should return a copy of options not a reference', () => {
      const result1 = builder.where({ id: 1 }).build()
      const result2 = builder.build()

      expect(result1).toEqual(result2)
      expect(result1).not.toBe(result2) // ✅ different references
    })

    it('should return empty object when nothing is set', () => {
      const result = builder.build()
      expect(result).toEqual({})
    })
  })

  describe('reset', () => {
    it('should clear all options', () => {
      const result = builder.where({ id: 1 }).skip(10).take(20).reset().build()

      expect(result).toEqual({})
    })

    it('should return builder instance for chaining after reset', () => {
      const result = builder.where({ id: 1 }).reset().where({ id: 2 }).build()

      expect(result.where).toEqual({ id: 2 })
    })
  })

  describe('chaining', () => {
    it('should support full chain', () => {
      const result = FindOptionsBuilder.create()
        .where({ title: Op.like('one') })
        .addRelation('author')
        .select({ id: true, title: true })
        .orderBy({ title: 'ASC' })
        .skip(0)
        .take(10)
        .build()

      expect(result).toEqual({
        where: { title: Op.like('one') },
        relations: { author: true },
        select: { id: true, title: true },
        orderBy: { title: 'ASC' },
        skip: 0,
        take: 10
      })
    })
  })
})
