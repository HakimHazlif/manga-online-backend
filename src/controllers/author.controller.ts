import catchAsync from '../utils/catchAsync'
import { BaseController } from '../core/base.controller'
import { Author } from '../entities/author.entity'
import { AuthorService } from '../services/author.service'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { authorService } from '../config/instances'
import { FindAuthorParams } from '../dtos/author/find-author.params'

export class AuthorController extends BaseController<
  Author,
  AuthorService,
  FindAuthorParams
> {
  constructor() {
    super(authorService)
  }

  findOwnManga = catchAsync(async (req, res, next) => {
    const { authorId, type } = req.params
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    const [manga, total] = await this.service.findMangaByAuthorAndType(
      Number(authorId),
      type,
      pagination,
      sortation
    )

    res.status(200).json({
      status: 'seccuss',
      data: manga,
      metadata: {
        page: pagination.offset === 0 ? 1 : pagination.offset / 20 + 1,
        resultsNumber: manga?.length || 0,
        pages: pagination.limit > 0 ? Math.ceil(total / pagination.limit) : 0,
        total
      }
    })
  })

  specifyAuthorOfManga = catchAsync(async (req, res, next) => {
    const authorId = req.params.id
    const { mangaId, type } = req.body

    // if (!Object.values(AuthorType).includes(type))
    //   return next(new AppError('type must be 1 or 2', 400))

    await this.service.sepecifyAuthorOfManga(
      Number(authorId),
      Number(mangaId),
      type
    )

    res.status(201).json({
      status: 'success',
      message: 'the author with manga has been sepecified'
    })
  })
}
