import { BaseFilterParams } from '../../common/filter.params'
import { BookmarkStatus } from '../../types/bookmark.type'

export class FindBookmarkParamsDto implements Partial<BaseFilterParams> {
  userId: number
  mangaId: number
  chapterId?: number
  status: BookmarkStatus
}
