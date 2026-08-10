export interface IPost {
  id: number

  userId: number

  title: string

  status: number

  content: string

  mangaId: number | null

  createdAt: Date

  updatedAt: Date

  user: IUser
}
export interface TPost {
  id: string

  userId: string

  title: string

  status: number

  content: string

  mangaId: string | null

  createdAt: Date

  updatedAt: Date

  user: TUser
}
