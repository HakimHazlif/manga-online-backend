export interface IRating {
  id: number

  score: number

  userId: number

  mangaId: number

  ipAddress: string | null

  createdAt: Date

  updatedAt: Date

  manga: IManga

  user: IUser
}
