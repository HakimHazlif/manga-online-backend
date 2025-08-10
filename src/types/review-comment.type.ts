import { EmbeddedUser } from './user.types'

export enum ReactionTypes {
  like = 'like',
  love = 'love',
  haha = 'haha',
  wow = 'wow',
  sad = 'sad',
  angry = 'angry'
}

export enum CommentStatus {
  active = 'active',
  deleted = 'deleted',
  hidden = 'hidden'
}

export enum CommentableTypes {
  reviews = 'reviews',
  chapters = 'chapters',
  posts = 'posts'
}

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
