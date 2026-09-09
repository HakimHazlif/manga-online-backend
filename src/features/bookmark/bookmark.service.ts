import { AggregateResult } from '../../adapters/prisma/prisma.args'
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

  async getBookmarkedMangaCount(id: number): Promise<number> {
    const result = (await this.repository.aggregate({
      groupBy: ['id'],
      where: { mangaId: id },
      count: { id: true }
    })) as { id: string; count_id: number }[]

    return result[0]['count_id'] ?? 0
  }

  async getBookmarkedChaptersCount(id: number): Promise<number> {
    const result = (await this.repository.aggregate({
      groupBy: ['id'],
      where: { chapterId: id },
      count: { id: true }
    })) as { id: string; count_id: number }[]

    return result[0]['count_id'] ?? 0
  }
}
