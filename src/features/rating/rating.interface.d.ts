export interface IRating {
  id: string

  score: number

  userId: string

  mangaId: string

  ipAddress: string | null

  createdAt: Date

  updatedAt: Date

  manga: IManga

  user: IUser
}
export interface TRating {
  id: string

  score: number

  userId: string

  mangaId: string

  ipAddress: string | null

  createdAt: Date

  updatedAt: Date

  manga: TManga

  user: TUser
}
