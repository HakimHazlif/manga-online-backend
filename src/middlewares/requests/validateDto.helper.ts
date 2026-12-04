import { validate } from 'class-validator'
import AppError from '../../utils/error/AppError'
import { getAllConstraints } from '../../utils/helperFuns'
import { ClassConstructor, plainToInstance } from 'class-transformer'
import { trimStrings } from './validateBodyDto.middleware'

export async function validateDto<T extends Record<string, any>>(
  dtoClass: ClassConstructor<T>,
  reqObj: any
): Promise<T> {
  const dtoObj = plainToInstance(dtoClass, trimStrings(reqObj), {
    excludeExtraneousValues: true
  })

  const errors = await validate(dtoObj)

  // TODO: don't return strings, return plain object instead. allow client to read them as unordered list.
  // You must to change the AppError's first argument to accept plain object as well
  // If so, you must modify all middlewares that use this function to recieve array or string
  if (errors.length > 0) {
    const formatted = errors.map((err) => {
      const constraints = getAllConstraints(err)
      return constraints ? Object.values(constraints).join(' + ') : ''
    })

    throw new AppError(formatted.join(' + '), 400)
  }

  return cleanObjFromUndefined(dtoObj)
}

export function cleanObjFromUndefined<T extends Record<string, any>>(
  obj: T
): T {
  Object.entries(obj).map(([key, value]) => {
    if (value === undefined) delete obj[key]
  })

  return obj
}
