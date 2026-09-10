export interface IStatus {
  id: string

  label: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}
export interface TStatus {
  id: string

  label: string

  createdAt: Date

  updatedAt: Date

  manga: TManga[]
}
