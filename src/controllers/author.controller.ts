import catchAsync from '../utils/catchAsync'
import { BaseController } from './handleFactory'
import { Author } from '../entities/author.entity'
import { AuthorService } from '../services/author.service'
import { FindAuthorParams } from '../dtos/author/find-author.params'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'

export class AuthorController extends BaseController<
  Author,
  AuthorService,
  FindAuthorParams
> {
  constructor() {
    super(new AuthorService())
  }

  findOwnManga = catchAsync(async (req, res, next) => {
    const { authorId, type } = req.params
    const pagination: PaginationParams = req.pagination ?? {
      limit: 20,
      offset: 0
    }
    const sortation: SortationParams = req.sortation ?? {
      sortBy: 'createdAt',
      sortOrder: 'DESC'
    }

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
