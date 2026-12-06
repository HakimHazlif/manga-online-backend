import { ChapterService } from './chapter.service'
import { FindChapterParams } from './dto/find-chapter.params'
import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { IChapter } from './chapter.interface'
import { BaseController } from '../../core/controllers/base.controller'
import { OkResponse } from '../../utils/response/OkResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { FilterParams } from '../../common/filter.params'
import AppError from '../../utils/error/AppError'
import { chapterSelector } from '../../adapters/prisma/selectors/chapter.selector'
import { commentSelector } from '../../adapters/prisma/selectors/comment.selector'
import { pageSelector } from '../../adapters/prisma/selectors/page.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { tryCatch } from 'bullmq'
import { viewerKey } from '../../core/cache/cacheKey'
import { pipeline } from 'stream/promises'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { PermissionsService } from '../permission/permissions.service'
import HttpRequest from '../../common/interfaces/HttpRequest'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { SyncPagesDto } from './page/dto/sync-pages.dto'
import { isAdmin } from '../../utils/permissions/requestPermissions'

const FORBIDDEN_MESSAGE = 'غير مسموح لك بالقيام بهذا الإجراء'

/** Any of these lets a user see every chapter in the dashboard. */
const MANAGE_ANY_CHAPTER = [
  'add_chapter_to_any_manga',
  'edit_any_chapter',
  'delete_any_chapter'
]

const uploadedImages = (req: HttpRequest): Express.Multer.File[] =>
  Array.isArray(req.files) ? req.files : []

export class ChapterController extends BaseController<
  IChapter,
  ChapterService
> {
  constructor(
    chapterService: ChapterService,
    private readonly permissionService: PermissionsService
  ) {
    super(chapterService)
  }

  findRecent = catchAsync(async (req, res, next) => {
    const chapters = await this.service.readManyBy({
      select: {
        ...chapterSelector,
        ...commonSelector,
        manga: { id: true, slug: true, name: true }
      },
      take: 5,
      orderBy: { createdAt: 'DESC' }
    })

    new OkResponse(res, chapters).send()
  })

  findBySearch = catchAsync(async (req, res, next) => {
    const search: string = res.locals.search
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IChapter> = res.locals.sorting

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

  findOneById = catchAsync(async (req, res, next) => {
    const { id } = req.params

    let result = await this.service.readOneBy({
      where: { id },
      select: { ...chapterSelector, ...commonSelector },
      include: {
        pages: { select: pageSelector, orderBy: { slug: 'ASC' } }
      }
    })

    const counted = await this.service.countView(id, viewerKey(req))

    new OkResponse(
      res,
      counted ? { ...result, views: (result.views ?? 0) + 1 } : result
    ).send()
  })

  getChaptersByMangaId = catchAsync(async (req, res, next) => {
    const filters: FilterParams<IChapter> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IChapter> = res.locals.sorting

    const mangaId = res.locals.mangaId

    // Override the mangaId.. it is specified for /api/v4/manga/slug/:slug/chapters
    const [results, total] = await this.service.findAll(
      { mangaId, ...filters },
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

  // This is required
  getAllMangaChapters = catchAsync(async (req, res, next) => {
    const chapters = await this.service.findAllChapters(res.locals.mangaId)

    new OkResponse(res, chapters).send()
  })

  getBySlug = catchAsync(async (req, res, next) => {
    const { mangaId } = res.locals
    const { chapterSlug } = req.params

    let chapter = await this.service.findBySlug(chapterSlug, mangaId)

    try {
      await this.service.incrementBy({
        where: { slug: chapterSlug },
        field: 'views',
        value: 1
      })
      chapter = { ...chapter, views: chapter.views! + 1 }
    } catch {
      // silent error
    }

    new OkResponse(res, chapter).send()
  })

  // Use polymorphism principle to create this middleware in other controllers according to their needs.
  // e.g: where: { mangaId, userId }, where: { name, date, userId }
  strictToOwner = catchAsync(async (req, res, next) => {
    const user = req.user
    const permissions = new Set(req?.permissions?.map((p) => p.name) ?? [])
    const { id } = req.params

    if (!user)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    // `restrictTo` lets ADMIN through without `req.permissions`.
    if (isAdmin(req)) return next()

    // DOTO (chapter:test): Update the chapter tests for this last change
    if (permissions.has('edit_any_chapter')) return next()
    if (permissions.has('delete_any_chapter')) return next()

    const owned = await this.service.findOne({
      where: { id, userId: user.id }
    })

    if (!owned)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    next()
  })

  /**
   * For `GET /chapters/mine`: every chapter for users who may act on any
   * chapter, otherwise only their own. `req.permissions` holds only what
   * `restrictTo('manage_chapters')` asked for, so the role is checked here.
   */
  scopeToManageable = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) return next(new AppError(FORBIDDEN_MESSAGE, 403))

    const filters: WhereCondition<IChapter> = res.locals.filterQueries ?? {}
    const canManageAny =
      isAdmin(req) ||
      (
        (await this.permissionService.isRoleHasPermissions(
          user.roleId,
          MANAGE_ANY_CHAPTER
        )) ?? []
      ).length > 0

    res.locals.filterQueries = canManageAny
      ? filters
      : { ...filters, userId: user.id }

    next()
  })

  findManageable = catchAsync(async (req, res, next) => {
    const filters: WhereCondition<IChapter> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IChapter> = res.locals.sorting

    const [results, total] = await this.service.findManageable(
      filters,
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

  findPages = catchAsync(async (req, res, next) => {
    const pages = await this.service.findPages(req.params.id)

    new OkResponse(res, pages).send()
  })

  /**
   * `POST /chapters`. JSON keeps its former behaviour; multipart/form-data
   * creates the pages from the `images` files, in order.
   */
  createChapter = catchAsync(async (req, res, next) => {
    const userId = req.user?.id
    if (!userId) return next(new AppError(FORBIDDEN_MESSAGE, 403))

    const data: Partial<IChapter> = { ...req.body, userId }

    const chapter = req.is('multipart/form-data')
      ? await this.service.createWithImages(data, uploadedImages(req))
      : await this.service.createOne(data)

    new CreatedResponse(res, chapter).send()
  })

  updateChapter = catchAsync(async (req, res, next) => {
    const chapter = await this.service.updateChapter(req.params.id, req.body)

    new OkResponse(res, chapter).send()
  })

  deleteChapter = catchAsync(async (req, res, next) => {
    await this.service.deleteChapter(req.params.id)

    res.sendStatus(204)
  })

  syncPages = catchAsync(async (req, res, next) => {
    const { order }: SyncPagesDto = req.body

    const pages = await this.service.syncPages(
      req.params.id,
      order,
      uploadedImages(req)
    )

    new OkResponse(res, pages).send()
  })

  downloadPages = catchAsync(async (req, res, next) => {
    const { fileName, stream } = await this.service.createPagesArchive(
      req.params.id as string
    )

    res.attachment(fileName)

    try {
      await pipeline(stream, res)
    } catch (error) {
      // The headers are already sent: pipeline has destroyed the response,
      // so the client sees a failed download. Only log real faults.
      const { code } = error as NodeJS.ErrnoException
      if (code !== 'ERR_STREAM_PREMATURE_CLOSE')
        console.error('[download] could not send the chapter archive', error)
    }
  })
}
