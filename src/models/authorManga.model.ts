import pool from '../database'
import Query from '../utils/query'

export interface AuthorMangaType {
  id?: number
  type: number
  manga_id: number
  author_manga: number
}

const AuthorMangaReference = new Query<AuthorMangaType>('author_manga', pool)

export default AuthorMangaReference
