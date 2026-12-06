import { PageService } from './page.service'
import { IPage } from './page.interface'
import { BaseController } from '../../../core/controllers/base.controller'
import { ChapterService } from '../chapter.service'
import catchAsync from '../../../utils/catchAsync'
import AppError from '../../../utils/error/AppError'
import { isAdmin } from '../../../utils/permissions/requestPermissions'

const FORBIDDEN_MESSAGE = 'غير مسموح لك بالقيام بهذا الإجراء'

export class PageController extends BaseController<IPage, PageService> {
  constructor(
    pageService: PageService,
    private readonly chapterService: ChapterService
  ) {
    super(pageService)
  }

  /**
   * Page writes need `edit_any_chapter`, or `edit_chapter` on a chapter the
   * user owns. The chapter comes from `body.chapterId` (create) or from the
   * page in `params.id` (update, delete).
   */
  strictToChapterOwner = catchAsync(async (req, res, next) => {
    const user = req.user

    if (!user) return next(new AppError(FORBIDDEN_MESSAGE, 403))
    if (isAdmin(req)) return next()
    if (req.permissions?.some((p) => p.name === 'edit_any_chapter'))
      return next()

    let chapterId: unknown = req.body?.chapterId

    if (req.params.id) {
      const page = await this.service.findOne({
        where: { id: req.params.id },
        select: { id: true, chapterId: true }
      })

      // An unknown page is reported as 404 by the handler that follows.
      if (!page) return next()
      chapterId = page.chapterId
    }

    if (typeof chapterId !== 'string') return next()

    const owned = await this.chapterService.findOne({
      where: { id: chapterId, userId: user.id },
      select: { id: true }
    })

    // An unknown chapter keeps its former response (foreign key error).
    if (!owned) {
      const exists = await this.chapterService.findOne({
        where: { id: chapterId },
        select: { id: true }
      })
      if (exists) return next(new AppError(FORBIDDEN_MESSAGE, 403))
    }

    next()
  })
}
