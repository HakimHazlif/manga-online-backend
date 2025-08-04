import pool from '../database'
import Query from '../utils/query'

export interface PageTyep {
  id?: number
  image: string | null
  slug: number
  external: number
  chapter_id: number
  created_at?: string
  updated_at?: string
}

const Page = new Query<PageTyep>('page', pool)

export default Page
