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
