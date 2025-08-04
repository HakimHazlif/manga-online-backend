import pool from '../database'
import Query from '../utils/query'

export interface CategoryType {
  id: number
  name: string
  slug: string
  created_at: string
  updated_at: string
}

const Category = new Query<CategoryType>('category', pool)

export default Category
