export interface ICategory {
  id: string

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}
