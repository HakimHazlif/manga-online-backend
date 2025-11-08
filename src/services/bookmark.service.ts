import { BaseService } from '../core/base.service'
import { Repository } from 'typeorm'
import { Bookmark } from '../entities/bookmark.entity'
import { FindBookmarkParamsDto } from '../dtos/bookmark/find-bookmark.dto'

export class BookmarkService extends BaseService<
  Bookmark,
  FindBookmarkParamsDto
> {
  constructor(bookmarkRepository: Repository<Bookmark>) {
    super(bookmarkRepository, 'bookmarks')
  }
}
