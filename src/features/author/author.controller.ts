import catchAsync from '../../utils/catchAsync'
import { AuthorService } from './author.service'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { FindAuthorParams } from './dto/find-author.params'
import { IAuthor } from './author.interface'
import { BaseController } from '../../core/controllers/base.controller'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'

export class AuthorController extends BaseController<
  IAuthor,
  AuthorService,
  FindAuthorParams
> {
  constructor(authorService: AuthorService) {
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

    new OkResponseWithMetadata(
      res,
      manga,
      pagination.offset,
      pagination.limit,
      total
    ).send()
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

    new OkResponse(res, undefined, 'تم ربط المؤلف مع المانجا').send()
  })
}
