import { isUppercase } from 'class-validator'

export function getOffsetByPageParam(page: number): number {
  if (page <= 0) return 0

  return page * 20 - 20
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
