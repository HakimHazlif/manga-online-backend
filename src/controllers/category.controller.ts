import { addOne, getAll, updateOne } from '../controllers/handleFactory'

export const getAllCategories = getAll({
  table: 'category',
  tableLabel: 'category'
})
export const createCategory = addOne('category', 'category')
export const updateCategory = updateOne('category', 'category')
