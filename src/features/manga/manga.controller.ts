import { MangaService } from './manga.service'
import catchAsync from '../../utils/catchAsync'
import { FindMangaParams } from './dto/find-manga.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { IManga } from './manga.interface'
import { BaseController } from '../../core/controllers/base.controller'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { FilterParams } from '../../common/filter.params'
import AppError from '../../utils/error/AppError'
import { WhereCondition } from '../../core/ports/RepositoryOptions'

export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  getByCategoryId = catchAsync(async (req, res, next) => {
    const categoryId = req.params.id
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IManga> = res.locals.sorting

    const [results, total] = await this.service.findMangaByCategoryId(
      { categoryId },
      pagination,
      { [sorting.sortBy]: sorting.sortOrder }
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  getSimilarManga = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.findOneBySlug(slug, {
      include: {
        categoryManga: true
      }
    })

    const categoryIds: string[] = manga.categoryManga.map((c) => c.category.id)

    const selected = await this.service.findSimilarManga(
      manga.id,
      manga.typeId,
      categoryIds
    )

    const mangas = selected.map(({ categoryManga, ...manga }) => ({
      ...manga,
      categories: categoryManga.map((cm) => cm.category)
    }))

    new OkResponse(res, mangas).send()
  })

  getMangaByItsSlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.service.findOneBySlug(slug, {})

    res.locals.mangaId = manga.id
    next()
  })

  strictToOwner = catchAsync(async (req, res, next) => {
    const user = req.user
    const { id } = req.params

    if (!user)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    if (user.role.name === 'Admin') return next()

    const finded = await this.service.findOneBy({
      where: { id, userId: user.id }
    })

    if (!finded)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    next()
  })

  strictToMangaOwner = catchAsync(async (req, res, next) => {
    const user = req.user
    const { mangaId } = req.body

    if (!user)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    const manga = await this.service.findOne({
      where: { id: mangaId },
      select: { id: true, userId: true }
    })

    if (!manga) return next(new AppError('لم يتم العثور على المانغا', 404))

    console.log({ manga, user })
    // TODO: add permission edit_any_chapter insead of isAdmin check
    if (user.role.name !== 'Admin' && manga.userId !== user.id)
      return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

    next()
  })
}
