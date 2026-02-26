// adapters/typeorm/OptionsTranslator.spec.ts
import { FindOptionsTranslator } from './findOptionsTranslator'
import { Operator } from '../../core/constants/Operator.enum'
import {
  Like,
  MoreThan,
  MoreThanOrEqual,
  LessThan,
  Not,
  In,
  IsNull,
  Between
} from 'typeorm'

describe('FindOptionsTranslator', () => {
  describe('translateToFindMany', () => {
    it('should return empty object when no options provided', () => {
      const result = FindOptionsTranslator.translateToFindMany({})
      expect(result).toEqual({})
    })

    it('should translate simple where condition', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: { title: 'one' }
      })

      expect(result.where).toEqual({ title: 'one' })
    })

    it('should translate where with operator', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: { age: { [Operator.GREATER_THAN]: 18 } }
      })

      expect(result.where).toEqual({ age: MoreThan(18) })
    })

    it('should translate where as array', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: [{ title: 'one' }, { title: 'two' }]
      })

      expect(result.where).toEqual([{ title: 'one' }, { title: 'two' }])
    })

    it('should translate select', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        select: { id: true, title: true }
      })

      expect(result.select).toEqual({ id: true, title: true })
    })

    it('should translate nested select', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        select: {
          id: true,
          user: { id: true, username: true }
        }
      })

      expect(result.select).toEqual({
        id: true,
        user: { id: true, username: true }
      })
    })

    it('should translate simple relations', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        relations: { author: true, category: true }
      })

      expect(result.relations).toEqual(['author', 'category'])
    })

    it('should translate nested relations', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        relations: {
          posts: {
            relations: { comments: true }
          }
        }
      })

      expect(result.relations).toContain('posts')
      expect(result.relations).toContain('posts.comments')
    })

    it('should extract relation selects', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        relations: {
          posts: {
            select: { id: true, title: true }
          }
        }
      })

      console.log(result)

      expect(result.relations).toContain('posts')
      expect((result.select as any)?.posts).toEqual({ id: true, title: true })
    })

    it('should translate orderBy', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        orderBy: { title: 'ASC', createdAt: 'DESC' }
      })

      expect(result.order).toEqual({ title: 'ASC', createdAt: 'DESC' })
    })

    it('should translate skip and take', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        skip: 10,
        take: 20
      })

      expect(result.skip).toBe(10)
      expect(result.take).toBe(20)
    })

    it('should translate full options', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: { title: { [Operator.LIKE]: '%one%' } },
        select: { id: true, title: true },
        relations: { author: true },
        orderBy: { title: 'ASC' },
        skip: 0,
        take: 10
      })

      expect(result.where).toEqual({ title: Like('%one%') })
      expect(result.select).toEqual({ id: true, title: true })
      expect(result.relations).toContain('author')
      expect(result.order).toEqual({ title: 'ASC' })
      expect(result.skip).toBe(0)
      expect(result.take).toBe(10)
    })
  })

  describe('translateToFindOne', () => {
    it('should strip skip and take from options', () => {
      const result = FindOptionsTranslator.translateToFindOne({
        where: { id: 1 },
        skip: 10,
        take: 20
      }) as any

      expect(result.skip).toBeUndefined()
      expect(result.take).toBeUndefined()
    })

    it('should keep where, select, relations and order', () => {
      const result = FindOptionsTranslator.translateToFindOne({
        where: { id: 1 },
        select: { id: true },
        relations: { author: true },
        orderBy: { title: 'ASC' }
      }) as any

      expect(result.where).toEqual({ id: 1 })
      expect(result.select).toEqual({ id: true })
      expect(result.relations).toContain('author')
      expect(result.order).toEqual({ title: 'ASC' })
    })
  })

  describe('translateToFindOptionsWhere', () => {
    it('should translate simple where condition', () => {
      const result = FindOptionsTranslator.translateToFindOptionsWhere({
        id: 1
      })
      expect(result).toEqual({ id: 1 })
    })

    it('should translate where with operator', () => {
      const result = FindOptionsTranslator.translateToFindOptionsWhere({
        age: { [Operator.GREATER_THAN]: 18 }
      })

      expect(result).toEqual({ age: MoreThan(18) })
    })

    it('should translate array of where conditions', () => {
      const result = FindOptionsTranslator.translateToFindOptionsWhere([
        { id: 1 },
        { id: 2 }
      ])

      expect(result).toEqual([{ id: 1 }, { id: 2 }] as any)
    })
  })

  describe('translateForDeepPartial', () => {
    it('should translate single entity', () => {
      const result = FindOptionsTranslator.translateForDeepPartial({
        title: 'one'
      })

      expect(result).toEqual({ title: 'one' })
    })

    it('should translate array of entities', () => {
      const result = FindOptionsTranslator.translateForDeepPartial([
        { title: 'one' },
        { title: 'two' }
      ])

      expect(result).toEqual([{ title: 'one' }, { title: 'two' }])
    })

    it('should convert operators in entity', () => {
      const result = FindOptionsTranslator.translateForDeepPartial({
        age: { [Operator.GREATER_THAN]: 18 }
      }) as any

      expect(result.age).toEqual(MoreThan(18))
    })
  })

  describe('translateWhereCondition — AND/OR logic', () => {
    it('should merge AND conditions into single object', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: {
          AND: [
            { role: 'admin' },
            { age: { [Operator.GREATER_THAN_OR_EQUAL]: 18 } }
          ]
        }
      })

      expect(result.where).toEqual({
        role: 'admin',
        age: MoreThanOrEqual(18)
      })
    })

    it('should translate OR conditions into array', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: {
          OR: [{ role: 'admin' }, { role: 'moderator' }]
        }
      })

      expect(result.where).toEqual([{ role: 'admin' }, { role: 'moderator' }])
    })

    it('should handle nested OR inside AND', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: {
          OR: [
            { role: 'admin' },
            {
              AND: [
                { role: 'moderator' },
                { age: { [Operator.GREATER_THAN_OR_EQUAL]: 5 } }
              ]
            }
          ]
        }
      })

      expect(result.where).toEqual([
        { role: 'admin' },
        { role: 'moderator', age: MoreThanOrEqual(5) }
      ])
    })

    it('should handle multiple operators in where', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: {
          age: { [Operator.GREATER_THAN]: 10 },
          title: { [Operator.LIKE]: '%one%' },
          status: { [Operator.NOT_EQUALS]: 'inactive' }
        }
      })

      expect(result.where).toEqual({
        age: MoreThan(10),
        title: Like('%one%'),
        status: Not('inactive')
      })
    })

    it('should handle IS_NULL operator', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: { deletedAt: { [Operator.IS_NULL]: true } }
      })

      expect(result.where).toEqual({ deletedAt: IsNull() })
    })

    it('should handle IN operator', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: { id: { [Operator.IN]: [1, 2, 3] } }
      })

      expect(result.where).toEqual({ id: In([1, 2, 3]) })
    })

    it('should handle BETWEEN operator', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: { age: { [Operator.BETWEEN]: [18, 30] } }
      })

      expect(result.where).toEqual({ age: Between(18, 30) })
    })

    it('should handle plain values without operators', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: { title: 'one', status: 'active' }
      })

      expect(result.where).toEqual({ title: 'one', status: 'active' })
    })

    it('should handle nested where conditions', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        where: {
          user: {
            age: { [Operator.GREATER_THAN]: 18 }
          }
        }
      })

      expect(result.where).toEqual({
        user: { age: MoreThan(18) }
      })
    })
  })

  describe('translateRelations', () => {
    it('should handle mixed true and object relations', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        relations: {
          author: true,
          posts: {
            select: { id: true, title: true },
            relations: { comments: true }
          }
        }
      })

      expect(result.relations).toContain('author')
      expect(result.relations).toContain('posts')
      expect(result.relations).toContain('posts.comments')
      expect((result.select as any)?.posts).toEqual({ id: true, title: true })
    })

    it('should handle deeply nested relations', () => {
      const result = FindOptionsTranslator.translateToFindMany({
        relations: {
          posts: {
            relations: {
              comments: {
                relations: { author: true }
              }
            }
          }
        }
      })

      expect(result.relations).toContain('posts')
      expect(result.relations).toContain('posts.comments')
      expect(result.relations).toContain('posts.comments.author')
    })
  })
})
