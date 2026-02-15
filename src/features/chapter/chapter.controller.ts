import { ChapterService } from './chapter.service'
import { FindChapterParams } from './dto/find-chapter.params'
import catchAsync from '../../utils/catchAsync'
import { MangaService } from '../manga/manga.service'
import AppError from '../../utils/error/AppError'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { IChapter } from './chapter.interface'
import { BaseController } from '../../core/controllers/base.controller'
import { OkResponse } from '../../utils/response/OkResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'

export class ChapterController extends BaseController<
  IChapter,
  ChapterService,
  FindChapterParams
> {
  constructor(
    chapterService: ChapterService,
    private mangaService: MangaService
  ) {
    super(chapterService)
  }

  getMangaChapters = catchAsync(async (req, res, next) => {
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

  getAllMangaChapters = catchAsync(async (req, res, next) => {
    const chapters = await this.service.findAllChapters(res.locals.mangaId)

    new OkResponse(res, chapters).send()
  })

  getChapterBySlug = catchAsync(async (req, res, next) => {
    const { chapterSlug } = req.params

    const chapter = await this.service.findChapterBySlug(
      chapterSlug,
      Number(res.locals.mangaId)
    )

    new OkResponse(res, chapter).send()
  })
}
