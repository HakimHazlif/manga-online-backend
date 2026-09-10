export interface IAuthor {
  id: string
  name: string
  createdAt: Date
  updatedAt: Date
  manga: IManga[]
}
