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
import AppError from '../../utils/error/AppError'
import { WhereCondition } from '../../core/ports/RepositoryOptions'

export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  findBySearch = catchAsync(async (req, res, next) => {
    const search: string = res.locals.search
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IManga> = res.locals.sorting

    const [results, total] = await this.service.search(
      { name: search },
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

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

  strictToOwner = catchAsync(async (req, res, next) => {
    const user = req.user
    const { id } = req.params
    const permissions = new Set(req?.permissions?.map((p) => p.name) ?? [])

    if (!user)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    if (permissions.has('edit_any_manga')) return next()
    if (permissions.has('delete_any_manga')) return next()

    const owned = await this.service.findOne({
      where: { id, userId: user.id }
    })

    if (!owned)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    next()
  })

  strictToMangaOwner = catchAsync(async (req, res, next) => {
    const user = req.user
    const { mangaId } = req.body
    const permissions = new Set(req?.permissions?.map((p) => p.name) ?? [])

    if (!user)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    // TODO (chapter:test): add test for these new conditions
    if (permissions.has('add_chapter_to_any_manga')) return next()
    if (permissions.has('edit_any_chapter')) return next()
    if (permissions.has('delete_any_chapter')) return next()

    const manga = await this.service.findOneBy({
      where: { id: mangaId },
      select: { id: true, userId: true }
    })

    if (manga.userId !== user.id)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    next()
  })
}
