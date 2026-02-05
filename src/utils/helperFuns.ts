import { isUppercase, ValidationError } from 'class-validator'
import AppError from './appError.class'
import { User } from '../adapters/typeorm/entities/users.entity'
import { UserStatus } from '../types/user.enum'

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
