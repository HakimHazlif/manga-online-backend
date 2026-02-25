// core/query/Op.spec.ts
import { Operator } from './Operator.enum'
import { Op } from './Operators'

describe('Op', () => {
  describe('equal', () => {
    it('should return equals operator with value', () => {
      expect(Op.equal('sama')).toEqual({ [Operator.EQUALS]: 'sama' })
    })
  })

  describe('not', () => {
    it('should return not equals operator with value', () => {
      expect(Op.not('sama')).toEqual({ [Operator.NOT_EQUALS]: 'sama' })
    })
  })

  describe('greatThan', () => {
    it('should return greater than operator with value', () => {
      expect(Op.greatThan(10)).toEqual({ [Operator.GREATER_THAN]: 10 })
    })
  })

  describe('graetThanOrEqual', () => {
    it('should return greater than or equal operator with value', () => {
      expect(Op.graetThanOrEqual(10)).toEqual({
        [Operator.GREATER_THAN_OR_EQUAL]: 10
      })
    })
  })

  describe('lessThan', () => {
    it('should return less than operator with value', () => {
      expect(Op.lessThan(10)).toEqual({ [Operator.LESS_THAN]: 10 })
    })
  })

  describe('lessThanOrEqual', () => {
    it('should return less than or equal operator with value', () => {
      expect(Op.lessThanOrEqual(10)).toEqual({
        [Operator.LESS_THAN_OR_EQUAL]: 10
      })
    })
  })

  describe('like', () => {
    it('should return like operator with pattern', () => {
      expect(Op.like('one%')).toEqual({ [Operator.LIKE]: 'one%' })
    })
  })

  describe('ilike', () => {
    it('should return ilike operator with pattern', () => {
      expect(Op.ilike('ONE%')).toEqual({ [Operator.ILIKE]: 'ONE%' })
    })
  })

  describe('in', () => {
    it('should return in operator with values array', () => {
      expect(Op.in([1, 2, 3])).toEqual({ [Operator.IN]: [1, 2, 3] })
    })

    it('should handle empty array', () => {
      expect(Op.in([])).toEqual({ [Operator.IN]: [] })
    })
  })

  describe('notIn', () => {
    it('should return not in operator with values array', () => {
      expect(Op.notIn([1, 2, 3])).toEqual({ [Operator.NOT_IN]: [1, 2, 3] })
    })
  })

  describe('isNull', () => {
    it('should return is null operator', () => {
      expect(Op.isNull()).toEqual({ [Operator.IS_NULL]: true })
    })
  })

  describe('isNotNull', () => {
    it('should return is not null operator', () => {
      expect(Op.isNotNull()).toEqual({ [Operator.IS_NOT_NULL]: true })
    })
  })

  describe('between', () => {
    it('should return between operator with min and max', () => {
      expect(Op.between(10, 20)).toEqual({ [Operator.BETWEEN]: [10, 20] })
    })
  })

  describe('notBetween', () => {
    it('should return not between operator with min and max', () => {
      expect(Op.notBetween(10, 20)).toEqual({
        [Operator.NOT_BETWEEN]: [10, 20]
      })
    })
  })

  describe('arrayContains', () => {
    it('should return array contains operator with values', () => {
      expect(Op.arrayContains([1, 2])).toEqual({
        [Operator.ARRAY_CONTAINS]: [1, 2]
      })
    })
  })

  describe('arrayContainedBy', () => {
    it('should return array contained by operator with values', () => {
      expect(Op.arrayContainedBy([1, 2])).toEqual({
        [Operator.ARRAY_CONTAINED_BY]: [1, 2]
      })
    })
  })

  describe('arrayOverlap', () => {
    it('should return array overlap operator with values', () => {
      expect(Op.arrayOverlap([1, 2])).toEqual({
        [Operator.ARRAY_OVERLAP]: [1, 2]
      })
    })
  })

  describe('value types', () => {
    it('should handle string values', () => {
      expect(Op.equal('text')).toEqual({ [Operator.EQUALS]: 'text' })
    })

    it('should handle number values', () => {
      expect(Op.equal(42)).toEqual({ [Operator.EQUALS]: 42 })
    })

    it('should handle null values', () => {
      expect(Op.equal(null)).toEqual({ [Operator.EQUALS]: null })
    })

    it('should handle boolean values', () => {
      expect(Op.equal(true)).toEqual({ [Operator.EQUALS]: true })
    })
  })
})
