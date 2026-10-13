import { MangaService } from './manga.service'
import catchAsync from '../../utils/catchAsync'
import { FindMangaParams } from './dto/find-manga.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { IManga } from './manga.interface'
import { BaseController } from '../../core/controllers/base.controller'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { FilterParams } from '../../common/filter.params'

export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  getByCategoryId = catchAsync(async (req, res, next) => {
    const categoryId = req.params.id
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IManga> = res.locals.sorting

    const [results, total] = await this.service.findMangaByCategoryId(
      { categoryId },
      pagination,
      { [sorting.sortBy]: sorting.sortOrder }
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  findAll = catchAsync(async (req, res, next) => {
    const filters: FilterParams<IManga> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IManga> = res.locals.sorting
    const search: string = req.query.search as string

    // I may use redis here to cache the data, but I must discuss with owner first

    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sorting,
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

    const manga = await this.service.findOneBySlug(slug, {
      include: { categories: true }
    })

    const categoryIds: string[] = manga.categories.map((c) => c.id)

    const similarMangas = await this.service.findSimilarManga(
      manga.id,
      manga.typeId,
      categoryIds
    )

    new OkResponse(res, similarMangas).send()
  })

  getMangaByItsSlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.findOneBySlug(slug, {})

    res.locals.mangaId = manga.id
    next()
  })
}
