import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { RatingBodyDto } from './dto/rating-body.dto'
import { RatingService } from './rating.service'
import { IRating } from './rating.interface'
import catchAsync from '../../utils/catchAsync'
import { BaseController } from '../../core/controllers/base.controller'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import AppError from '../../utils/error/AppError'

export class RatingController extends BaseController<IRating, RatingService> {
  constructor(ratingService: RatingService) {
    super(ratingService)
  }

  add = catchAsync(async (req, res, next) => {
    if (!req.user)
      return next(new AppError('جلسة منتهية. يرجى إعادة تسجيل الدخول', 403))

    const newRating = {
      userId: req.user.id,
      mangaId: req.params.id,
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })

  addByGuest = catchAsync(async (req, res, next) => {
    const newRating = {
      ipAddress: req.ipAddress,
      mangaId: req.params.id,
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })

  findOneOwn = catchAsync(async (req, res, next) => {
    if (!req.user)
      return next(new AppError('جلسة منتهية. يرجى إعادة تسجيل الدخول', 403))

    const where = {
      userId: req.user.id,
      mangaId: req.params.id
    }

    const bookmark = await this.service.findOneBy({ where })

    new OkResponse(res, bookmark).send()
  })

  findOneByGuest = catchAsync(async (req, res, next) => {
    const where = {
      ipAddress: req.ipAddress,
      mangaId: req.params.id
    }

    const rating = await this.service.findOneBy({ where })

    new OkResponse(res, rating).send()
  })

  findAllOwn = catchAsync(async (req, res, next) => {
    const filters: RatingBodyDto = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IRating> = res.locals.sorting

    if (!req.user)
      return next(new AppError('جلسة منتهية. يرجى إعادة تسجيل الدخول', 403))

    let ratingWhere: {
      userId: string
    } & RatingBodyDto = {
      userId: req.user.id,
      ...filters
    }

    const [ratings, total] = await this.service.findAll(
      ratingWhere,
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      ratings,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  updateOwn = catchAsync(async (req, res, next) => {
    if (!req.user)
      return next(new AppError('جلسة منتهية. يرجى إعادة تسجيل الدخول', 403))

    const where = {
      userId: req.user.id,
      mangaId: req.params.id
    }

    const rating = await this.service.findOneBy({ where })

    const updatedRating = await this.service.update({
      where: { id: rating.id },
      update: {
        score: req.body.score
      }
    })

    new OkResponse(res, updatedRating).send()
  })

  updateByGuest = catchAsync(async (req, res, next) => {
    const where = {
      ipAddress: req.ipAddress,
      mangaId: req.params.id
    }

    const rating = await this.service.findOneBy({ where })

    const updatedRating = await this.service.update({
      where: { id: rating.id },
      update: {
        score: req.body.score
      }
    })

    new OkResponse(res, updatedRating).send()
  })

  removeOwn = catchAsync(async (req, res, next) => {
    if (!req.user)
      return next(new AppError('جلسة منتهية. يرجى إعادة تسجيل الدخول', 403))

    const rating = {
      userId: req.user.id,
      mangaId: req.params.id
    }

    await this.service.deleteBy(rating)

    res.sendStatus(204)
  })

  findAverage = catchAsync(async (req, res, next) => {
    const ratingAverage = await this.service.getAverage(req.params.id)

    new OkResponse(res, ratingAverage).send()
  })

  // GET /api/v1/manga/[id]/rating/count
  findCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')
    const currentCategory = currentPath[3]
    const correctCategories = ['manga']

    if (!correctCategories.includes(currentCategory))
      return next(new AppError('لا يمكن إيجاد طلبك سوي للمانجا', 400))

    const count = await this.service.getCount(req.params.id)

    new OkResponse(res, { count }).send()
  })

  // mergeRating = catchAsync(async (req, res, next) => {
  //   if (!req.user)
  //     return next(new AppError('جلسة منتهية. يرجى إعادة تسجيل الدخول', 403))

  //   await this.service.mergeRating({
  //     ipAddress: req.ipAddress,
  //     userId: req.user.id
  //   })

  //   new OkResponse(res, { message: 'تم دمج التقييمات بنجاح' }).send()
  // })
}
