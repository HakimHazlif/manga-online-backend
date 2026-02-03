export interface ICategory {
  id: number

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}
