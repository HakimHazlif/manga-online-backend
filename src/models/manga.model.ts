import pool from '../database'
import Query from '../utils/query'

export interface MangaType {
  id: number
  name: string
  slug: string
  status_id: number
  author: string
  otherNames?: string
  releaseDate?: string
  summary?: string
  cover?: number
  hot?: number
  caution: number
  views?: number
  bulkStatus?: number
  artist?: string
  type_id: number
  user_id?: number
  created_at?: string
  updated_at?: string
}

const Manga = new Query<MangaType>('manga', pool)

export default Manga
