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
import { RatingService } from '../rating/rating.service'
import HttpRequest from '../../common/interfaces/HttpRequest'
import { UpdateMangaDto } from './dto/update-manga.dto'

const FORBIDDEN_MESSAGE = 'غير مسموح لك بالقيام بهذا الإجراء'

/** Whether the role holds `name` among the permissions the route asked for. */
const hasPermission = (req: HttpRequest, name: string): boolean =>
  (req.permissions ?? []).some((permission) => permission.name === name)

export class MangaController extends BaseController<IManga, MangaService> {
  constructor(
    mangaService: MangaService,
    private readonly ratingService: RatingService
  ) {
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

  getStats = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const result = await this.service.findStats(id)

    new OkResponse(res, result).send()
  })

  // // Override the findOneBySlug method to include rating in the response
  // findOneBySlug = catchAsync(async (req, res, next) => {
  //   const { slug } = req.params

  //   const result = await this.service.readOneBySlug(slug, {
  //     include: { categories: true, status: true }
  //   })

  //   if (!result)
  //     return next(
  //       new AppError(`لم يتم العثور على العنصر المرتبط بـslug: ${slug}`, 404)
  //     )

  //   new OkResponse(res, result).send()
  // })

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

  // middleware
  getMangaByItsSlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.readOneBySlug(slug, {})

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

  /**
   * Middleware for `GET /manga/mine`: limits the list to the manga of the
   * logged-in user, unless they may edit or delete any manga.
   */
  scopeToManageable = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) return next(new AppError(FORBIDDEN_MESSAGE, 403))

    const canManageAny =
      hasPermission(req, 'edit_any_manga') ||
      hasPermission(req, 'delete_any_manga')

    const filters: WhereCondition<IManga> = res.locals.filterQueries ?? {}

    res.locals.filterQueries = canManageAny
      ? filters
      : { ...filters, userId: user.id }

    next()
  })

  /**
   * Middleware for `PATCH /manga/:id`, after the body is validated.
   * - `hot` needs `manage_hot_manga`, on any manga.
   * - Other fields need `edit_manga` on the own manga, or `edit_any_manga`.
   */
  authorizeUpdate = catchAsync(async (req, res, next) => {
    const user = req.user
    const { id } = req.params
    const { hot, ...fields }: UpdateMangaDto = req.body

    if (!user) return next(new AppError(FORBIDDEN_MESSAGE, 403))

    if (hot !== undefined && !hasPermission(req, 'manage_hot_manga'))
      return next(new AppError(FORBIDDEN_MESSAGE, 403))

    const editsFields = Object.values(fields).some(
      (value) => value !== undefined
    )

    if (!editsFields || hasPermission(req, 'edit_any_manga')) return next()

    if (!hasPermission(req, 'edit_manga'))
      return next(new AppError(FORBIDDEN_MESSAGE, 403))

    const owned = await this.service.findOne({
      where: { id, userId: user.id }
    })

    if (!owned) return next(new AppError(FORBIDDEN_MESSAGE, 403))

    next()
  })

  strictToMangaOwner = catchAsync(async (req, res, next) => {
    const user = req.user
    const { mangaId } = req.body
    const permissions = new Set(req?.permissions?.map((p) => p.name) ?? [])

    if (!user)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    // `restrictTo` lets ADMIN through without filling `req.permissions`.
    if (user.role?.name === 'ADMIN') return next()
    // Only this permission lets a user add chapters to manga they don't own.
    if (permissions.has('add_chapter_to_any_manga')) return next()

    const manga = await this.service.findOneBy({
      where: { id: mangaId },
      select: { id: true, userId: true }
    })

    if (manga.userId !== user.id)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    next()
  })
}
