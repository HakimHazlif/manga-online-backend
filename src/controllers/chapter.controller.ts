import { Chapter } from '../entities/chapter.entity'
import { ChapterService } from '../services/chapter.service'
import { BaseController } from '../core/base.controller'
import { FindChapterParams } from '../dtos/chapter/find-chapter.params'

export class ChapterController extends BaseController<
  Chapter,
  ChapterService,
  FindChapterParams
> {
  constructor(chapterService: ChapterService) {
    super(chapterService, 'pages')
  }
}
