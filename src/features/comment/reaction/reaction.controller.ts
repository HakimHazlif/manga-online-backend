import { BaseController } from '../../../core/controllers/base.controller'
import catchAsync from '../../../utils/catchAsync'
import AppError from '../../../utils/error/AppError'
import { CreatedResponse } from '../../../utils/response/CreateResponse'
import { OkResponse } from '../../../utils/response/OkResponse'
import {
  ReactionModel,
  ReactionModelName,
  ReactionService
} from './reaction.service'

export class ReactionController<
  TModel extends ReactionModelName,
  TService extends ReactionService<TModel>
> extends BaseController<ReactionModel<TModel>, TService> {
  constructor(reactionService: TService) {
    super(reactionService)
  }

  create = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const newReact = {
      userId: req.user.id,
      commentId: req.params.commentId,
      reactionType: req.body.reactionType
    }

    const item = await this.service.createOne(newReact)

    new CreatedResponse(res, item).send()
  })

  update = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const where = {
      userId: req.user.id,
      commentId: req.params.commentId
    }

    const reaction = await this.service.findOneAndUpdate({
      find: { where },
      update: {
        reactionType: req.body.reactionType
      }
    })

    new OkResponse(res, reaction).send()
  })

  delete = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    await this.service.deleteBy({
      userId: req.user.id,
      commentId: req.params.commentId
    })

    res.sendStatus(204)
  })
}
