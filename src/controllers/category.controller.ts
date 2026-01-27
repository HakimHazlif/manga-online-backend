import { BaseController } from '../core/base.controller'
import { FindCategoryParams } from '../dtos/category/find-category.params'
import { CategoryService } from '../services/category.service'
import { ICategory } from '../types/entities/category.interface'

export class CategoryController extends BaseController<
  ICategory,
  CategoryService,
  FindCategoryParams
> {
  constructor(categoryService: CategoryService) {
    super(categoryService, 'manga')
  }
}
