import pool from '../database'
import Query from '../utils/query'

export interface ChapterType {
  id: number
  slug: string
  name: string
  number?: string
  volume?: string
  reviews_cout?: number
  manga_id?: number
  user_id?: number
  created_at?: string
  updated_at?: string
}

const Chapter = new Query<ChapterType>('chapter', pool)

export default Chapter
