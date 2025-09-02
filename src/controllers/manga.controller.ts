import { BaseController } from '../core/base.controller'
import { MangaService } from '../services/manga.service'
import { Manga } from '../entities/manga.entity'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { OkResponse } from '../utils/successfulResponse.class'

export class MangaController extends BaseController<
  Manga,
  MangaService,
  FindMangaParams
> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  getMangaBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.findOneBy({ slug })

    if (!manga)
      return next(new AppError(`The item with slug ${slug} not found`, 404))

    new OkResponse(res, manga).send()
  })
}
