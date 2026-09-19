import { BaseController } from '../../../core/controllers/base.controller'
import catchAsync from '../../../utils/catchAsync'
import AppError from '../../../utils/error/AppError'
import { CreatedResponse } from '../../../utils/response/CreateResponse'
import { OkResponse } from '../../../utils/response/OkResponse'
import { IReaction } from './reaction.interface'
import { ReactionService } from './reaction.service'

export class ReactionController extends BaseController<
  IReaction,
  ReactionService
> {
  constructor(reactionService: ReactionService) {
    super(reactionService)
  }

  creat = catchAsync(async (req, res, next) => {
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

    const reaction = await this.service.findOneAndUpdate(where, {
      reactionType: req.body.reactionType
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
