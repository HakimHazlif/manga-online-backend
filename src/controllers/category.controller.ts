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
export const createCategory = addOne(Category, 'category')
export const updateCategory = updateOne(Category, 'category')
export const deleteCategory = deleteOne('category', 'category', 'WHERE id = ?')
