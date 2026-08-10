export interface IComictype {
  id: number

  label: string

  createdAt: Date

  updatedAt: Date

  manga: IManga[]
}
export interface TComictype {
  id: string

  label: string

  createdAt: Date

  updatedAt: Date

  manga: TManga[]
}
