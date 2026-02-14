import { FindCategoryParams } from './dto/find-category.params'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ICategory } from './category.interface'
import { BaseService } from '../../core/services/base.service'

export class CategoryService extends BaseService<
  ICategory,
  FindCategoryParams
> {
  constructor(
    protected readonly categoryRepository: IBaseRepository<ICategory>
  ) {
    super(categoryRepository, 'category')
  }
}
