import {
  addOne,
  BaseController,
  deleteOne,
  getAll,
  updateOne
} from '../controllers/handleFactory'
import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service'

export class CategoryController extends BaseController<
  Category,
  CategoryService,
  FindCategoryParams
> {
  constructor() {
    super(new CategoryService(), 'manga')
  }
}

// export const getAllCategories = getAll({
//   Model: Category,
//   tableLabel: 'category'
// })
// export const createCategory = addOne(Category, 'category')
// export const updateCategory = updateOne(Category, 'category')
// export const deleteCategory = deleteOne(Category, 'category')
