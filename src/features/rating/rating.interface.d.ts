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
