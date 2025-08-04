import {
  addOne,
  deleteOne,
  getAll,
  updateOne
} from '../controllers/handleFactory'
import Category from '../models/category.model'

export const getAllCategories = getAll({
  Model: Category,
  tableLabel: 'category'
})
export const createCategory = addOne('category', 'category')
export const updateCategory = updateOne('category', 'category')
export const deleteCategory = deleteOne('category', 'category', 'WHERE id = ?')
