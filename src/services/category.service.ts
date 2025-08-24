import { categoryRepository } from '../config/instances'
import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { BaseService } from '../core/base.service'

export class CategoryService extends BaseService<Category> {
  constructor() {
    super(categoryRepository, 'category')
  }
}
