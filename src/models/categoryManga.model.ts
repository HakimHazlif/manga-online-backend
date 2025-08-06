import pool from '../database'
import Query from '../utils/query'

export interface CategoryMangaType {
  id?: number
  manga_id: number
  category_manga: number
}

const CategoryMangaReference = new Query<CategoryMangaType>(
  'category_manga',
  pool
)

export default CategoryMangaReference
