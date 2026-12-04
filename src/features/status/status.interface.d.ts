import { IManga } from "../manga/manga.interface"

export interface IStatus {
  id: string

  label: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}
