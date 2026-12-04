import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ICategory } from './category.interface'
import { BaseService } from '../../core/services/base.service'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { categorySelector } from '../../adapters/prisma/selectors/category.selector'

export class CategoryService extends BaseService<ICategory> {
  constructor(
    protected readonly categoryRepository: IBaseRepository<ICategory>
  ) {
    const selectCategory: SelectConfig<ICategory> = {
      ...commonSelector,
      ...categorySelector
    }
    super(categoryRepository, selectCategory, 'category')
  }
}
