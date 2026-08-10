import { RequestBody } from '../../types/filter'
import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'

type ReqParams = {
  param: string
  isNumric: boolean
}

export const validRequiredParams = (
  requiredParams: ReqParams[] = [{ param: 'id', isNumric: false }]
) =>
  catchAsync(async (req, res, next) => {
    requiredParams.forEach((r) => {
      const param = req.params[r.param]

      if (r.isNumric && isNaN(Number(param)))
        return next(
          new AppError(`قيمة غير صالحة: يجب أن يكون ${r.param} عددا`, 400)
        )

      if (!param)
        return next(new AppError(`الـparameter المطلوب مفقود: ${r.param}`, 400))
    })

    next()
  })
