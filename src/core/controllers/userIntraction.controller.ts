import { BaseFilterParams } from '../../common/filter.params'
import catchAsync from '../../utils/catchAsync'
import AppError from '../../utils/error/AppError'
import { OkResponse } from '../../utils/response/OkResponse'
import { ObjectLiteral } from '../ports/Objectliteral'
import { UserInteractionService } from '../services/userInteraction.service'
import { BaseController } from './base.controller'

export abstract class UserInteractionController<
  TEntity extends ObjectLiteral,
  IUserInractionService extends UserInteractionService<TEntity, TFilterParams>,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> extends BaseController<TEntity, IUserInractionService, TFilterParams> {
  constructor(protected readonly service: IUserInractionService) {
    super(service)
  }

  getInteractionCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')
    const currentCategory = currentPath[3]
    const currentType = currentPath[5]
    const correctCategories = ['manga', 'chapters']
    const correctTypes = ['bookmarks', 'favorites', 'ratings']

    if (!correctCategories.includes(currentCategory))
      return next(new AppError('لا يمكن إيجاد طلبك سوى للفصول أو المانجا', 400))

    if (!correctTypes.includes(currentType))
      return next(
        new AppError(
          'لا يمكن إيجاد طلبك إلا للإعجابات، الإشارات المرجعية أو التقييمات',
          400
        )
      )

    const count = await this.service.getInteractionCount(
      Number(req.params.id),
      currentType as 'bookmarks' | 'favorites' | 'ratings',
      currentCategory as 'manga' | 'chapters'
    )

    new OkResponse(res, { count }).send()
  })
}
