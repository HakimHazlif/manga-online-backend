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

export class ChapterController extends BaseController<
  IChapter,
  ChapterService
> {
  constructor(chapterService: ChapterService) {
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
