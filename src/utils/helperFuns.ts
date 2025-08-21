import { isUppercase } from 'class-validator'
import AppError from './appError.class'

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

export function matchRexegError(
  regex: RegExp,
  originMsg: string | undefined,
  defaultErr: string
): string[] {
  const match = originMsg?.match(regex)

  if (!match) {
    throw new AppError(defaultErr, 400)
  }

  return match
}
