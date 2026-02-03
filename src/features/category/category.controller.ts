import { BaseController } from '../../core/base.controller'
import { FindCategoryParams } from '../../dtos/category/find-category.params'
import { ICategory } from './category.interface'
import { CategoryService } from './category.service'

export class CategoryController extends BaseController<
  ICategory,
  CategoryService,
  FindCategoryParams
> {
  constructor(categoryService: CategoryService) {
    super(categoryService)
  }
}
