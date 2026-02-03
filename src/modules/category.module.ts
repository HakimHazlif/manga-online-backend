import { ormConfiguration } from '../config/db'
import { CategoryController } from '../controllers/category.controller'
import { CategoryService } from '../services/category.service'

const { service: categoryService, controller: categoryController } =
  ormConfiguration.createModule('Category', CategoryService, CategoryController)

export { categoryService, categoryController }
