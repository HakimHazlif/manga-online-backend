import { ICategory } from './category.interface'
import { CategoryService } from './category.service'
import { BaseController } from '../../core/controllers/base.controller'

export class CategoryController extends BaseController<
  ICategory,
  CategoryService
> {
  constructor(categoryService: CategoryService) {
    super(categoryService)
  }
}
