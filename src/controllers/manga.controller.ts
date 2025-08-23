import { BaseController } from './handleFactory'
import { MangaService } from '../services/manga.service'
import { Manga } from '../entities/manga.entity'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'

export class MangaController extends BaseController<Manga, MangaService> {
  mangaService = new MangaService()

  constructor() {
    super(new MangaService())
  }

  getMangaBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.mangaService.findOneBy({ slug })

    if (!manga)
      return next(new AppError(`The item with slug ${slug} not found`, 404))

    res.status(200).json({
      status: 'success',
      data: manga
    })
  })
}
