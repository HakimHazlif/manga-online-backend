import { FindCategoryParams } from '../dtos/category/find-category.params'
import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { ICategory } from '../types/entities/category.interface'

export class CategoryService extends BaseService<
  ICategory,
  FindCategoryParams
> {
  constructor(
    protected readonly categoryRepository: IBaseRepository<
      ICategory,
      RepositoryConfig
    >
  ) {
    super(categoryRepository, 'category')
  }
}
