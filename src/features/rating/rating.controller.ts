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

  addRatingByUser = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const newRating = {
      userId: req.user.id,
      mangaId: req.params.id,
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })

  addRatingByGuest = catchAsync(async (req, res, next) => {
    const newRating = {
      ipAddress: req.ipAddress,
      mangaId: req.params.id,
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })

  findOwnRating = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const where = {
      userId: req.user.id,
      mangaId: req.params.id
    }

    const bookmark = await this.service.findOneBy({ where })

    new OkResponse(res, bookmark).send()
  })

  findGuestRating = catchAsync(async (req, res, next) => {
    const where = {
      ipAddress: req.ipAddress,
      mangaId: req.params.id
    }

    const bookmark = await this.service.findOneBy({ where })

    new OkResponse(res, bookmark).send()
  })

  findOwnRatings = catchAsync(async (req, res, next) => {
    const filters: RatingBodyDto = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IRating> = res.locals.sorting

    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    let bookmarkWere: {
      userId: string
    } & RatingBodyDto = {
      userId: req.user.id,
      ...filters
    }

    const [bookmarks, total] = await this.service.findAll(
      bookmarkWere,
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      bookmarks,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  updateOwnRating = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const where = {
      userId: req.user.id,
      mangaId: req.params.id
    }

    const rating = await this.service.findOneBy({ where })

    const updatedBookmark = await this.service.update({
      where: { id: rating.id },
      update: {
        score: req.body.score
      }
    })

    new OkResponse(res, updatedBookmark).send()
  })

  updateGuestRating = catchAsync(async (req, res, next) => {
    const where = {
      ipAddress: req.ipAddress,
      mangaId: req.params.id
    }

    const rating = await this.service.findOneBy({ where })

    const updatedBookmark = await this.service.update({
      where: { id: rating.id },
      update: {
        score: req.body.score
      }
    })

    new OkResponse(res, updatedBookmark).send()
  })

  removeOwnRating = catchAsync(async (req, res, next) => {
    if (!req.user) return next(new AppError('لم يتم العثور على أي حساب', 404))

    const rating = {
      userId: req.user.id,
      mangaId: req.params.id
    }

    await this.service.deleteBy(rating)

    res.sendStatus(204)
  })

  findMangaRatingAvrage = catchAsync(async (req, res, next) => {
    const ratingAvrage = await this.service.getMangaRatingAvrage(req.params.id)

    new OkResponse(res, ratingAvrage).send()
  })

  // GET /api/v1/manga/[id]/rating/count
  getBookmarkedCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')
    const currentCategory = currentPath[3]
    const correctCategories = ['manga']

    if (!correctCategories.includes(currentCategory))
      return next(new AppError('لا يمكن إيجاد طلبك سوي للمانجا', 400))

    const count = await this.service.getRatedMangaCount(req.params.id)

    new OkResponse(res, { count }).send()
  })
}
