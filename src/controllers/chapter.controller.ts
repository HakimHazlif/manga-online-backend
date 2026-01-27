import { ChapterService } from '../services/chapter.service'
import { BaseController } from '../core/base.controller'
import { FindChapterParams } from '../dtos/chapter/find-chapter.params'
import catchAsync from '../utils/catchAsync'
import {
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'
import { MangaService } from '../services/manga.service'
import AppError from '../utils/appError.class'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { IChapter } from '../types/entities/chapter.interface'

export class ChapterController extends BaseController<
  IChapter,
  ChapterService,
  FindChapterParams
> {
  constructor(
    chapterService: ChapterService,
    private mangaService: MangaService
  ) {
    super(chapterService, 'pages')
  }

  getMangaByItsSlug = catchAsync(async (req, res, next) => {
    const { mangaSlug } = req.params

    const manga = await this.mangaService.findOneBySlug(mangaSlug)

    res.locals.mangaId = manga.id
    next()
  })

  getAllChaptersOfManga = catchAsync(async (req, res, next) => {
    const chapters = await this.service.findAllChapters(res.locals.mangaId)

    new OkResponse(res, chapters).send()
  })

  getChaptersByMangaSlug = catchAsync(async (req, res, next) => {
    const filters: FindChapterParams = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    filters.mangaId = String(res.locals.mangaId)

    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sortation
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  getChapterBySlugAndMangaIdWithPages = catchAsync(async (req, res, next) => {
    const { slug, mangaSlug } = req.params

    const manga = await this.mangaService.findOneMangaByIdOrSlug({
      slug: mangaSlug
    })

    if (!manga)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ${mangaSlug}`, 404)
      )

    const chapter = await this.service.findChapterBySlugAndMangaIdWithPages(
      slug,
      Number(manga.id)
    )

    new OkResponse(res, chapter).send()
  })
}
