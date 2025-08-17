import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { FindChapterParams } from '../dtos/chapter/find-chapter.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Chapter } from '../entities/chapter.entity'
import { BaseService } from './base.service'

export class ChapterService extends BaseService<Chapter, FindMangaParams> {
  constructor() {
    super(Chapter, 'chapter')
  }
}
