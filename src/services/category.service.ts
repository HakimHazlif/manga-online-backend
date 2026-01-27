import { FindCategoryParams } from '../dtos/category/find-category.params'
import { Category } from '../entities/category.entity'
import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class CategoryService extends BaseService<Category, FindCategoryParams> {
  constructor(
    protected readonly categoryRepository: IBaseRepository<
      Category,
      RepositoryConfig
    >
  ) {
    super(categoryRepository, 'category')
  }
}
