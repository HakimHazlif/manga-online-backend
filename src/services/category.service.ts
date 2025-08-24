import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { BaseService } from '../core/base.service'
import { Repository } from 'typeorm'

export class CategoryService extends BaseService<Category, FindCategoryParams> {
  constructor(categoryRepository: Repository<Category>) {
    super(categoryRepository, 'category')
  }
}
