import { IManga } from '../manga/manga.interface'
import { ICategoryManga } from './categoryManga.interface'

export interface ICategory {
  id: string

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}

export type ICategoryWithMangaCount = ICategory & { mangaCount: number }
