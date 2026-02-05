import ormModule from '../../config/ormModule'
import { CategoryController } from './category.controller'
import { CategoryService } from './category.service'

const { service: categoryService, controller: categoryController } =
  ormModule.createModule('Category', CategoryService, CategoryController)

export { categoryService, categoryController }
