import { IManga } from '../../manga/manga.interface'
import { IComment } from '../comment.interface'
import { IMangaCommentImage } from './mangaCommentImage.interface'
import { IMangaReaction } from './mangaReaction.interface'

export interface IMangaComment
  extends IComment<IManga, IMangaReaction, IMangaCommentImage> {}
