import pool from '../database'
import Query from '../utils/query'

export enum CommentableTypes {
  manga = 'manga',
  chapter = 'chapter',
  posts = 'posts'
}
export enum CommentStatus {
  active = 'active',
  deleted = 'deleted',
  hidden = 'hidden'
}

export interface CommentType {
  id: number
  content: string
  commentable_type: CommentableTypes
  commentable_id: number | null
  parent_id: number | null
  has_spoiler: number
  status?: CommentStatus
  user_id: number
  created_at?: string
  updated_at?: string
}

const Comment = new Query<CommentType>('comments', pool)

export default Comment
