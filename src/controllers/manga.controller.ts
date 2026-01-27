import { BaseController } from '../core/base.controller'
import { MangaService } from '../services/manga.service'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import {
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { IManga } from '../types/entities/manga.interface'

export class MangaController extends BaseController<
  IManga,
  MangaService,
  FindMangaParams
> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  findAll = catchAsync(async (req, res, next) => {
    const filters: FindMangaParams = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation
    const search: string = req.query.search as string

    // I may use redis here to cache the data, but I must discuss with owner first

    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sortation,
      search
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  getSimilarManga = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.findOneBySlug(slug, 'categories')

    const categoryIds: number[] = manga.categories.map((c) => c.id)

    const similarMangas = await this.service.findSimilarManga(
      manga.id,
      manga.typeId,
      categoryIds
    )

    new OkResponse(res, similarMangas).send()
  })

  getMangaBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.findOneMangaByIdOrSlug({ slug })

    if (!manga)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ${slug}`, 404)
      )

    new OkResponse(res, manga).send()
  })
}
