export interface IAuthor {
  id: number
  name: string
  createdAt: Date
  updatedAt: Date
  manga: IManga[]
}

export interface TAuthor {
  id: string
  name: string
  createdAt: Date
  updatedAt: Date
  manga: TManga[]
}
