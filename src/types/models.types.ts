import { MangaType } from '../models/manga.model'
import { AuthorType } from '../models/author.model'
import { UserType } from './user.types'
import { CategoryType } from '../models/category.model'
import { ChapterType } from '../models/chapter.model'
import { PageTyep } from '../models/page.model'
import { AuthorMangaType } from '../models/authorManga.model'
import { CategoryMangaType } from '../models/categoryManga.model'

export type Models =
  | UserType
  | MangaType
  | AuthorType
  | CategoryType
  | ChapterType
  | PageTyep
  | AuthorMangaType
  | CategoryMangaType
