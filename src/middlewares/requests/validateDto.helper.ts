import { validate } from 'class-validator'
import AppError from '../../utils/error/AppError'
import { getAllConstraints } from '../../utils/helperFuns'
import { plainToInstance } from 'class-transformer'

export async function validateDto(
  dtoClass: any,
  reqObj: any
): Promise<Record<string, any>> {
  const dtoObj = plainToInstance(dtoClass, reqObj, {
    excludeExtraneousValues: true
  })

  const errors = await validate(dtoObj)

  // TODO: don't return strings, return plain object instead. allow client to read them as unordered list.
  // You must to change the AppError's first argument to accept plain object as well
  if (errors.length > 0) {
    const formatted = errors.map((err) => {
      const constraints = getAllConstraints(err)
      return constraints ? Object.values(constraints).join(' + ') : ''
    })

    throw new AppError(formatted.join(' + '), 400)
  }

  return cleanObjFromUndefined(dtoObj)
}

export function cleanObjFromUndefined(
  obj: Record<string, any>
): Record<string, any> {
  const newObj = { ...obj }

  Object.entries(obj).map(([key, value]) => {
    if (value === undefined) delete newObj[key]
  })

  return newObj
}
