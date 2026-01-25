import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class CategoryService extends BaseService<Category, FindCategoryParams> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Category), 'category')
  }
}
