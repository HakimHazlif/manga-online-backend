import { isUppercase } from 'class-validator'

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
