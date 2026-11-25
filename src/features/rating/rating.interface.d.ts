export interface IRating {
  id: string

  score: number

  userId: string | null

  mangaId: string

  ipAddress: string | null

  createdAt: Date

  updatedAt: Date

  manga: IManga

  user: IUser
}
