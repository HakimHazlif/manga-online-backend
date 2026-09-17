import { IReaction } from '../../reaction/reaction.interface'
import { IPostComment } from './postComment.inteface'

export interface IPostReaction extends IReaction<IPostComment> {}
