import { categoryService } from '../config/instances'
import { BaseController } from '../core/base.controller'
import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service'

export class CategoryController extends BaseController<
  Category,
  CategoryService,
  FindCategoryParams
> {
  constructor() {
    super(categoryService, 'manga')
  }
}
