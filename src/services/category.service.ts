import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'

export class CategoryService extends BaseService<Category, FindCategoryParams> {
  constructor(entity: EntityTarget<Category>) {
    super(entity, 'category')
  }
}
