export interface IPost {
  id: string

  userId: string

  title: string

  status: number

  content: string

  mangaId: string | null

  createdAt: Date

  updatedAt: Date

  user: IUser
}
