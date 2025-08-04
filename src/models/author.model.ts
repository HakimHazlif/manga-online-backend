import pool from '../database'
import Query from '../utils/query'

export interface AuthorType {
  id: number
  name: string
  created_at: string
  updated_at: string
}

const Author = new Query<AuthorType>('author', pool)

export default Author
