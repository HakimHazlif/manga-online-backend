import { BaseFilterParams } from '../../common/filter.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { IBookmark } from '../../features/bookmark/bookmark.interface'
import { CreateOrUpdateBookmarkDto } from '../../features/bookmark/dto/create-bookmark.dto'
import { BookmarkStatus } from '../../features/bookmark/enums/BookmarkStatus'
import { IFavorite } from '../../features/favorite/favorite.interface'
import catchAsync from '../../utils/catchAsync'
import AppError from '../../utils/error/AppError'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { OkResponse } from '../../utils/response/OkResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { ObjectLiteral } from '../ports/Objectliteral'
import { UserInteractionService } from '../services/userInteraction.service'
import { BaseController } from './base.controller'

export abstract class UserInteractionController<
  TEntity extends IBookmark | IFavorite,
  IUserInractionService extends UserInteractionService<TEntity, TFilterParams>,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> extends BaseController<TEntity, IUserInractionService, TFilterParams> {
  constructor(protected readonly service: IUserInractionService) {
    super(service)
  }

  addToCollection = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')
    const currentCategory = currentPath[3]

    const newCollection: Partial<TEntity> = {
      userId: req.user!.id as number,
      mangaId: currentCategory === 'manga' ? Number(req.params.id) : null,
      chapterId: currentCategory === 'chapters' ? Number(req.params.id) : null
    } as Partial<TEntity>

    if (currentCategory === 'bookmarks')
      (newCollection as any).status =
        (req.body?.status as BookmarkStatus) || BookmarkStatus.OnHold

    const item = await this.service.createOne(newCollection)

    new CreatedResponse(res, item).send()
  })

  findOwn = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]

    const whereItem = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : null,
      chapterId: currentPath === 'chapters' ? Number(req.params.id) : null
    }

    const item = await this.service.findOneBy(whereItem)

    new OkResponse(res, item).send()
  })

  getInteractionCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')
    const currentCategory = currentPath[3]
    const currentType = currentPath[5]
    const correctCategories = ['manga', 'chapters']
    const correctTypes = ['bookmarks', 'favorites', 'ratings']

    if (!correctCategories.includes(currentCategory))
      return next(new AppError('لا يمكن إيجاد طلبك سوى للفصول أو المانجا', 400))

    if (!correctTypes.includes(currentType))
      return next(
        new AppError(
          'لا يمكن إيجاد طلبك إلا للإعجابات، الإشارات المرجعية أو التقييمات',
          400
        )
      )

    const count = await this.service.getInteractionCount(
      Number(req.params.id),
      currentType as 'bookmarks' | 'favorites' | 'ratings',
      currentCategory as 'manga' | 'chapters'
    )

    new OkResponse(res, { count }).send()
  })

  removeFromCollection = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const item = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : null,
      chapterId: currentPath === 'chapters' ? Number(req.params.id) : null
    }

    await this.service.deleteBy(item)

    res.sendStatus(204)
  })
}
