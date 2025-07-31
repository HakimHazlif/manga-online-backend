import { EmbeddedUser } from './user.types'

export type Comment = {
  id: number
  comment: string
  likes: number
  has_spoiler: number
  review_id: number
  created_at: string
  updated_at: string
  user: EmbeddedUser
}

export type Review = {
  id: number
  review: string
  rating: number
  likes: number
  has_spoiler: number
  created_at: string
  updated_at: string
  user: EmbeddedUser
  comments?: Comment[] | unknown[]
}
