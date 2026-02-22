import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { UserInteractionService } from '../../core/services/userInteraction.service'
import { IBookmark } from './bookmark.interface'

export class BookmarkService extends UserInteractionService<IBookmark> {
  constructor(
    protected readonly bookmarkRepository: IBaseRepository<IBookmark>,
    protected readonly ormModule: OrmModule
  ) {
    super(bookmarkRepository, 'bookmarks', ormModule)
  }
}
