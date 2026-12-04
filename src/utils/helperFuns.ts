import { isUppercase, ValidationError } from 'class-validator'
import AppError from './error/AppError'

export function getOffsetByPageParam(page: number, limit: number = 20): number {
  if (page <= 0) return 0

  return page * limit - limit
}

export function toSnakeCase(str: string): string {
  return str
    .split('')
    .map((letter: string) => {
      if (isUppercase(letter)) return `_${letter.toLowerCase()}`
      else return letter
    })
    .join('')
}

export function toCamelCase(str: string): string {
  return str
    .split('_')
    .map((word: string, index) => {
      if (index === 0) return word
      else return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join('')
}

export function convertKeysToCamelCase<TEntity extends Record<string, any>>(
  obj: TEntity
): TEntity {
  const convertedArr = Object.entries(obj).map(([key, value]) => {
    if (value instanceof Object) {
      return [toCamelCase(key), convertKeysToCamelCase(value)]
    }

    return [toCamelCase(key), value]
  })

  return Object.fromEntries(convertedArr)
}

export function camelizeSqlResult<TEntity extends Record<string, any>>(
  result: TEntity[]
): TEntity[] {
  return result.map((rst) => convertKeysToCamelCase(rst))
}

export function matchRexegError(
  regex: RegExp,
  originMsg: string | undefined,
  defaultErr: string,
  defaultCode: number = 400
): string[] {
  const match = originMsg?.match(regex)

  if (!match) {
    throw new AppError(defaultErr, defaultCode)
  }

  return match
}

export const getAllConstraints = (obj: ValidationError) => {
  if (obj?.constraints) return obj.constraints

  if (obj?.children?.length) {
    for (const child of obj.children) {
      if (child?.constraints) return child.constraints
    }

    for (const child of obj.children) {
      if (child?.children?.length) {
        for (const grandchild of child.children) {
          if (grandchild?.constraints) return grandchild.constraints
        }
      }
    }
  }

  return null
}
