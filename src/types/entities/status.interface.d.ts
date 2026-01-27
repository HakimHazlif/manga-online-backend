export interface IStatus {
  id: number

  label: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}
