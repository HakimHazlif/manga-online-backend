import { reactionSelector } from '../../../adapters/prisma/selectors/reaction.selector'
import { joinedUserSelector } from '../../../adapters/prisma/selectors/user.selector'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { SelectConfig } from '../../../core/ports/RepositoryOptions'
import { BaseService } from '../../../core/services/base.service'
import { IChapterComment } from '../chapter/chapterComment.inteface'
import { IMangaComment } from '../manga/mangaComment.inteface'
import { IPostComment } from '../post/postComment.inteface'
import { IReaction } from './reaction.interface'

export type ReactionModelName =
  'mangaReaction' | 'chapterReaction' | 'postReaction'

export type ReactionConfig = {
  mangaReaction: { comment: IMangaComment }
  chapterReaction: { comment: IChapterComment }
  postReaction: { comment: IPostComment }
}

export type ReactionModel<T extends ReactionModelName> = IReaction<
  ReactionConfig[T]['comment']
>

export class ReactionService<
  TModel extends ReactionModelName
> extends BaseService<ReactionModel<TModel>> {
  constructor(
    protected readonly reactionRepository: IBaseRepository<
      ReactionModel<TModel>
    >,
    modelName: ReactionModelName
  ) {
    const selectReaction: SelectConfig<ReactionModel<TModel>> = {
      ...reactionSelector,
      user: joinedUserSelector
    }
    super(reactionRepository, selectReaction, modelName)
  }
}
