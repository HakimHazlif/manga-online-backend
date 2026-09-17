import { IReaction } from '../../reaction/reaction.interface'
import { IMangaComment } from './mangaComment.inteface'

export interface IMangaReaction extends IReaction<IMangaComment> {}
