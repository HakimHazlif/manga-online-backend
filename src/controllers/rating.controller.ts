import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { BaseController } from '../core/base.controller'
import { RatingBodyDto } from '../dtos/rating/rating-body.dto'
import { Rating } from '../entities/rating.entity'
import { RatingService } from '../services/rating.service'
import catchAsync from '../utils/catchAsync'
import {
  CreatedResponse,
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'

export class RatingController extends BaseController<Rating, RatingService> {
  constructor(ratingService: RatingService) {
    super(ratingService)
  }

  addRatingByUser = catchAsync(async (req, res, next) => {
    const newRating = {
      userId: req.user?.id as number,
      mangaId: Number(req.params.id),
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })

  addRatingByGuest = catchAsync(async (req, res, next) => {
    const newRating = {
      ipAddress: req.ipAddress as string,
      mangaId: Number(req.params.id),
      score: Number(req.body.score)
    }

    const item = await this.service.createOne(newRating)

    new CreatedResponse(res, item).send()
  })

  findOwnRating = catchAsync(async (req, res, next) => {
    const ratingWhere = {
      userId: req.user?.id as number,
      mangaId: Number(req.params.id)
    }

    const bookmark = await this.service.findOneBy(ratingWhere)

    new OkResponse(res, bookmark).send()
  })

  findGuestRating = catchAsync(async (req, res, next) => {
    const ratingWhere = {
      ipAddress: req.ipAddress as string,
      mangaId: Number(req.params.id)
    }

    const bookmark = await this.service.findOneBy(ratingWhere)

    new OkResponse(res, bookmark).send()
  })

  findOwnRatings = catchAsync(async (req, res, next) => {
    const filters: RatingBodyDto = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    let bookmarkWere: {
      userId: number
    } & RatingBodyDto = {
      userId: req.user?.id as number,
      ...filters
    }

    const [bookmarks, total] = await this.service.findAll(
      bookmarkWere,
      pagination,
      sortation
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
    const ratingWhere = {
      userId: req.user?.id as number,
      mangaId: Number(req.params.id)
    }

    const rating = await this.service.findOneBy(ratingWhere)

    const updatedBookmark = await this.service.update(rating.id, {
      score: req.body.score
    })

    new OkResponse(res, updatedBookmark).send()
  })

  updateGuestRating = catchAsync(async (req, res, next) => {
    const ratingWhere = {
      ipAddress: req.ipAddress as string,
      mangaId: Number(req.params.id)
    }

    const rating = await this.service.findOneBy(ratingWhere)

    const updatedBookmark = await this.service.update(rating.id, {
      score: req.body.score
    })

    new OkResponse(res, updatedBookmark).send()
  })

  removeOwnRating = catchAsync(async (req, res, next) => {
    const rating = {
      userId: req.user?.id as number,
      mangaId: Number(req.params.id)
    }

    const item = await this.service.deleteBy(rating)

    res.sendStatus(204)
  })

  findMangaRatingAvrage = catchAsync(async (req, res, next) => {
    const ratingAvrage = await this.service.getMangaRatingAvrage(
      Number(req.params.id)
    )

    new OkResponse(res, ratingAvrage).send()
  })
}
