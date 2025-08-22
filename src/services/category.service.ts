import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { BaseService } from './base.service'

export class CategoryService extends BaseService<Category, FindCategoryParams> {
  constructor() {
    super(Category, 'category')
  }
}
