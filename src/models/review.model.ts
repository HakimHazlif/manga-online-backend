import pool from '../database'
import Query from '../utils/query'
import { CommentStatus } from './comment.model'

export interface ReviewsType {
  id: number
  review: string | null
  rataing: number | null
  has_spoiler?: number
  status: 'active' | 'deleted' | 'hidden'
  user_id: number
  manga_id: number
  created_at?: string
  updated_at?: string
}

const Review = new Query<ReviewsType>('reviews', pool)

export default Review
