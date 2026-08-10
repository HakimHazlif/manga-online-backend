export interface ICategory {
  id: number

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}
export interface TCategory {
  id: string

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  manga: TManga[]
}
