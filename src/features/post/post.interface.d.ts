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
