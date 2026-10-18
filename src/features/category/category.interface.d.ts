import { ICategoryManga } from './categoryManga.interface'

export interface ICategory {
  id: string

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  categoryManga: ICategoryManga[]
}
