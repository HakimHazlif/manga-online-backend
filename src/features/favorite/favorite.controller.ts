import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { IFavorite } from './favorite.interface'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import AppError from '../../utils/error/AppError'
import { MangaFavoriteService } from './manga/mangaFavorite.service'
import { ChapterFavoriteService } from './chapter/chapterFavorite.service'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { IMangaFavorite } from './manga/mangaFavorite.interface'
import { IChapterFavorite } from './chapter/chapterFavorite.interface'
import HttpRequest from '../../common/interfaces/HttpRequest'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { IUserInteraction } from '../../common/interfaces/IUserInteraction'

export class FavoriteController implements IUserInteraction {
  constructor(
    private readonly mangaFavoriteService: MangaFavoriteService,
    private readonly chapterFavoriteService: ChapterFavoriteService
  ) {}

  findOneOwn = catchAsync(async (req, res, next) => {
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const where = this.addCorrectReferenceId({ userId }, req)

    const item = await this.specifyService(req).findOneBy({ where })

    new OkResponse(res, item).send()
  })

  findAllOwn = catchAsync(async (req, res, next) => {
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IFavorite> = res.locals.sorting
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const [bookmarks, total] = await this.specifyService(req).findAll(
      { userId },
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      bookmarks,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  // GET /api/v1/manga/[id]/favorites/count
  // GET /api/v1/chapters/[id]/favorites/count
  getCount = catchAsync(async (req, res, next) => {
    let count = await this.specifyService(req).getItemCount(req.params.id)

    new OkResponse(res, { count }).send()
  })

  addToList = catchAsync(async (req, res, next) => {
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const newCollection = this.addCorrectReferenceId({ userId }, req)

    const item = await this.specifyService(req).createOne(newCollection)

    new CreatedResponse(res, item).send()
  })

  removeFromList = catchAsync(async (req, res, next) => {
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const item = this.addCorrectReferenceId({ userId }, req)

    await this.specifyService(req).deleteBy(item)

    res.sendStatus(204)
  })

  // API: /api/v1/manga/ => ['', 'api', 'v1', 'manga']
  // API: /api/v1/chapters/ => ['', 'api', 'v1', 'chapters']
  private specifyService(
    req: HttpRequest
  ): MangaFavoriteService | ChapterFavoriteService {
    const reference = this.extractRightRoute(req)

    return reference === 'manga'
      ? this.mangaFavoriteService
      : this.chapterFavoriteService
  }

  private addCorrectReferenceId(
    where: WhereCondition<IMangaFavorite>,
    req: HttpRequest
  ): WhereCondition<IMangaFavorite>
  private addCorrectReferenceId(
    where: WhereCondition<IChapterFavorite>,
    req: HttpRequest
  ): WhereCondition<IChapterFavorite>
  private addCorrectReferenceId(
    where: WhereCondition<IMangaFavorite> | WhereCondition<IChapterFavorite>,
    req: HttpRequest
  ): WhereCondition<IMangaFavorite> | WhereCondition<IChapterFavorite> {
    const reference = this.extractRightRoute(req)

    return reference === 'manga'
      ? { ...where, mangaId: req.params.id }
      : { ...where, chapterId: req.params.id }
  }

  private extractRightRoute(req: HttpRequest): 'manga' | 'chapters' {
    const currentPath = req.baseUrl.split('/')
    const reference = currentPath[3]

    if (reference !== 'manga' && reference !== 'chapters')
      throw new AppError('لا يمكن إيجاد طلبك سوى للفصول أو المانجا', 400)

    return reference
  }
}
