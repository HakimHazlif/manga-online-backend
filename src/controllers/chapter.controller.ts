import { Chapter } from '../entities/chapter.entity'
import { ChapterService } from '../services/chapter.service'
import { BaseController } from '../core/base.controller'
import { FindChapterParams } from '../dtos/chapter/find-chapter.params'
import catchAsync from '../utils/catchAsync'
import { OkResponse } from '../utils/successfulResponse.class'
import { MangaService } from '../services/manga.service'
import AppError from '../utils/appError.class'

export class ChapterController extends BaseController<
  Chapter,
  ChapterService,
  FindChapterParams
> {
  constructor(
    chapterService: ChapterService,
    private mangaService: MangaService
  ) {
    super(chapterService, 'pages')
  }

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
