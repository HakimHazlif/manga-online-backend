import { Response, NextFunction } from 'express'
import { BaseController } from '../core/base.controller'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { Reaction } from '../entities/reaction.entity'
import { ReactionService } from '../services/reaction.service'
import RequestHttp from '../types/request'
import catchAsync from '../utils/catchAsync'
import { CreatedResponse, OkResponse } from '../utils/successfulResponse.class'

export class ReactionController extends BaseController<
  Reaction,
  ReactionService
> {
  constructor(reactionService: ReactionService) {
    super(reactionService)
  }

  creat = catchAsync(async (req, res, next) => {
    const newReact = {
      userId: req.user?.id as number,
      commentId: Number(req.params.commentId),
      reactionType: req.body.reactionType
    }

    const item = await this.service.createOne(newReact)

    new CreatedResponse(res, item).send()
  })

  update = catchAsync(async (req, res, next) => {
    const where = {
      userId: req.user?.id as number,
      commentId: Number(req.params.commentId)
    }

    const reaction = await this.service.findOneAndUpdate(where, {
      reactionType: req.body.reactionType
    })

    new OkResponse(res, reaction).send()
  })

  delete = catchAsync(async (req, res, next) => {
    await this.service.deleteBy({
      userId: req.user?.id as number,
      commentId: Number(req.params.commentId)
    })

    res.sendStatus(204)
  })
}
