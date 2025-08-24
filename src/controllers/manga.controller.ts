import { BaseController } from '../core/base.controller'
import { MangaService } from '../services/manga.service'
import { Manga } from '../entities/manga.entity'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'
import { mangaService } from '../config/instances'
import { FindMangaParams } from '../dtos/manga/find-manga.params'

export class MangaController extends BaseController<
  Manga,
  MangaService,
  FindMangaParams
> {
  constructor() {
    super(mangaService)
  }

  getMangaBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.findOneBy({ slug })

    if (!manga)
      return next(new AppError(`The item with slug ${slug} not found`, 404))

    res.status(200).json({
      status: 'success',
      data: manga
    })
  })
}
