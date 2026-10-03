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

// Task: add permission for write chapters. only the allowed ones can add, patch, or delete a chapter
export class ChapterController extends BaseController<
  IChapter,
  ChapterService
> {
  constructor(chapterService: ChapterService) {
    super(chapterService)
  }

  getMangaChapters = catchAsync(async (req, res, next) => {
    const filters: FilterParams<IChapter> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IChapter> = res.locals.sorting

    filters.mangaId = res.locals.mangaId

    const [results, total] = await this.service.findAll(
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

  getAllMangaChapters = catchAsync(async (req, res, next) => {
    const chapters = await this.service.findAllChapters(res.locals.mangaId)

    new OkResponse(res, chapters).send()
  })

  getChapterBySlug = catchAsync(async (req, res, next) => {
    const { chapterSlug } = req.params

    const chapter = await this.service.findChapterBySlug(
      chapterSlug,
      res.locals.mangaId
    )

    new OkResponse(res, chapter).send()
  })
}
