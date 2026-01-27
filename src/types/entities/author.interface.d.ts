export interface IAuthor {
  id: number
  name: string
  createdAt: Date
  updatedAt: Date
  manga: IManga[]
}
