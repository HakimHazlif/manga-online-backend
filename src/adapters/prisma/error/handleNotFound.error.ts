import HttpError from '../../../common/interfaces/HttpError'
import { matchRexegError } from '../../../utils/helperFuns'
import AppError from '../../../utils/error/AppError'

export const handleWhereConditionNotFoundError = (err: HttpError) => {
  const regex =
    /The record searched for in the where condition \(`(.+?)\.(.+?) = (.+?)`\)/

  const [_, model, column] = matchRexegError(
    regex,
    err.message,
    'لم يتم العثور على السجل المطلوب'
  )

  if (model && column)
    return new AppError(
      `لم يتم العثور على السجل المطلوب ${column} في ${model}`,
      404
    )
  else return new AppError('لم يتم العثور على السجل المطلوب', 404)
}
