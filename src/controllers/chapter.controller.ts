import { FindChapterParams } from '../dtos/chapter/find-chapter.params'
import { Chapter } from '../entities/chapter.entity'
import { ChapterService } from '../services/chapter.service'
import catchAsync from '../utils/catchAsync'
import { getOffsetByPageParam } from '../utils/helperFuns'
import {
  addOne,
  BaseController,
  deleteOne,
  getAll,
  getOne,
  getOneToMany,
  updateOne
} from './handleFactory'

export class ChapterController extends BaseController<
  Chapter,
  ChapterService,
  FindChapterParams
> {
  constructor() {
    super(new ChapterService(), 'pages')
  }

  // findManyByMangaId = catchAsync(async (req, res, next) => {
  //   const mangaId = req.params.id

  //   const filters = req.filterQueries ?? {}
  //   const pagination = req.pagination ?? { limit: 20, offset: 0 }
  //   const sortation = req.sortation ?? {
  //     sortBy: 'createdAt',
  //     sortOrder: 'DESC'
  //   }
  //   const page = Number(req.query.page)
  //   const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0

  //   const [chapters, total] = await this.service.findManyByMangaId(
  //     Number(mangaId),
  //     filters,
  //     pagination,
  //     sortation
  //   )

  //   res.status(200).json({
  //     status: 'success',
  //     data: {
  //       results: chapters,
  //       page: pagination?.offset === 0 ? 1 : offset / 20 + 1,
  //       resultsNumber: chapters?.length || 0,
  //       pages: pagination?.limit > 0 ? Math.ceil(total / pagination?.limit) : 0,
  //       total
  //     }
  //   })
  // })
}

// export const getChapters = getAll({ Model: Chapter, tableLabel: 'chapters' })
// export const getChaptersOfManga = getAll({
//   Model: Chapter,
//   tableLabel: 'chapters'
// })
// export const getTargetChapter = getOneToMany({
//   Model: Chapter,
//   otherTable: 'page',
//   joinOn: 'page.chapter_id = chapter.id',
//   modelCols:
//     'id, name, slug, number, volume, reviews_count, manga_id, user_id, created_at',
//   joinedCols: 'id, image, slug,created_at, updated_at'
// })
// export const addChapter = addOne(Chapter, 'chapter', true)
// export const updateChapter = updateOne(Chapter, 'chapter')
// export const deleteChapter = deleteOne(Chapter, 'chapter')
