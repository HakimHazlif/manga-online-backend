import {
  ArrayContainedBy,
  ArrayContains,
  ArrayOverlap,
  Between,
  ILike,
  In,
  IsNull,
  LessThan,
  LessThanOrEqual,
  Like,
  MoreThan,
  MoreThanOrEqual,
  Not
} from 'typeorm'
import { Operator } from '../../core/constants/Operator.enum'
import { OperatorConverter } from './operatorConverter'

describe('OperatorConverter', () => {
  let converter: OperatorConverter

  beforeEach(() => {
    converter = new OperatorConverter()
  })

  describe('convert', () => {
    it('should return value as-is for EQUALS', () => {
      expect(converter.convert(Operator.EQUALS, 'sama')).toBe('sama')
    })

    it('should return Not() for NOT_EQUALS', () => {
      expect(converter.convert(Operator.NOT_EQUALS, 'sama')).toEqual(
        Not('sama')
      )
    })

    it('should return MoreThan() for GREATER_THAN', () => {
      expect(converter.convert(Operator.GREATER_THAN, 10)).toEqual(MoreThan(10))
    })

    it('should return MoreThanOrEqual() for GREATER_THAN_OR_EQUAL', () => {
      expect(converter.convert(Operator.GREATER_THAN_OR_EQUAL, 10)).toEqual(
        MoreThanOrEqual(10)
      )
    })

    it('should return LessThan() for LESS_THAN', () => {
      expect(converter.convert(Operator.LESS_THAN, 10)).toEqual(LessThan(10))
    })

    it('should return LessThanOrEqual() for LESS_THAN_OR_EQUAL', () => {
      expect(converter.convert(Operator.LESS_THAN_OR_EQUAL, 10)).toEqual(
        LessThanOrEqual(10)
      )
    })

    it('should return Like() for LIKE', () => {
      expect(converter.convert(Operator.LIKE, '%one%')).toEqual(Like('%one%'))
    })

    it('should return ILike() for ILIKE', () => {
      expect(converter.convert(Operator.ILIKE, '%ONE%')).toEqual(ILike('%ONE%'))
    })

    it('should return In() for IN', () => {
      expect(converter.convert(Operator.IN, [1, 2, 3])).toEqual(In([1, 2, 3]))
    })

    it('should return Not(In()) for NOT_IN', () => {
      expect(converter.convert(Operator.NOT_IN, [1, 2, 3])).toEqual(
        Not(In([1, 2, 3]))
      )
    })

    it('should return IsNull() for IS_NULL', () => {
      expect(converter.convert(Operator.IS_NULL, null)).toEqual(IsNull())
    })

    it('should return Not(IsNull()) for IS_NOT_NULL', () => {
      expect(converter.convert(Operator.IS_NOT_NULL, null)).toEqual(
        Not(IsNull())
      )
    })

    it('should return Between() for BETWEEN', () => {
      expect(converter.convert(Operator.BETWEEN, [10, 20])).toEqual(
        Between(10, 20)
      )
    })

    it('should return Not(Between()) for NOT_BETWEEN', () => {
      expect(converter.convert(Operator.NOT_BETWEEN, [10, 20])).toEqual(
        Not(Between(10, 20))
      )
    })

    it('should return ArrayContains() for ARRAY_CONTAINS', () => {
      expect(converter.convert(Operator.ARRAY_CONTAINS, [1, 2])).toEqual(
        ArrayContains([1, 2])
      )
    })

    it('should return ArrayContainedBy() for ARRAY_CONTAINED_BY', () => {
      expect(converter.convert(Operator.ARRAY_CONTAINED_BY, [1, 2])).toEqual(
        ArrayContainedBy([1, 2])
      )
    })

    it('should return ArrayOverlap() for ARRAY_OVERLAP', () => {
      expect(converter.convert(Operator.ARRAY_OVERLAP, [1, 2])).toEqual(
        ArrayOverlap([1, 2])
      )
    })

    it('should throw for unsupported operator', () => {
      expect(() => converter.convert('UNSUPPORTED' as any, 'value')).toThrow(
        'Unsupported operator: UNSUPPORTED'
      )
    })
  })
})
