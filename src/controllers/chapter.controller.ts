import { chapterService } from '../config/instances'
import { Chapter } from '../entities/chapter.entity'
import { ChapterService } from '../services/chapter.service'
import { BaseController } from '../core/base.controller'

export class ChapterController extends BaseController<Chapter, ChapterService> {
  constructor() {
    super(chapterService, 'pages')
  }
}
