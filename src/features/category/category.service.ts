import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ICategory, ICategoryWithMangaCount } from './category.interface'
import { ICategoryManga } from './categoryManga.interface'
import { BaseService } from '../../core/services/base.service'
import {
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { categorySelector } from '../../adapters/prisma/selectors/category.selector'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { Op } from '../../core/constants/Operators'
import AppError from '../../utils/error/AppError'

export class CategoryService extends BaseService<ICategory> {
  constructor(
    protected readonly categoryRepository: IBaseRepository<ICategory>,
    private readonly categoryMangaRepository: IBaseRepository<ICategoryManga>
  ) {
    const selectCategory: SelectConfig<ICategory> = {
      ...commonSelector,
      ...categorySelector
    }
    super(categoryRepository, selectCategory, 'category')
  }

  /** A page of categories, each with the number of manga bound to it. */
  async findAllWithMangaCount(
    filters?: WhereCondition<ICategory>,
    pagination?: PaginationParams,
    sorting?: SortingParams<ICategory>
  ): Promise<[ICategoryWithMangaCount[], number]> {
    const [categories, total] = await this.findAll(filters, pagination, sorting)

    if (categories.length === 0) return [[], total]

    // One grouped query for the whole page instead of one count per category
    const counts = await this.categoryMangaRepository.aggregate<{
      categoryId: string
      mangaCount: number
    }>({
      groupBy: ['categoryId'],
      where: { categoryId: Op.in(categories.map(({ id }) => id)) },
      count: { mangaId: { AS: 'mangaCount' } }
    })

    const countById = new Map(
      counts.map(({ categoryId, mangaCount }) => [categoryId, mangaCount])
    )

    return [
      categories.map((category) => ({
        ...category,
        mangaCount: countById.get(category.id) ?? 0
      })),
      total
    ]
  }

  /**
   * Refuses to delete a category that is bound to a manga. The foreign key is
   * `ON DELETE RESTRICT`, which covers a manga bound after this check.
   */
  async deleteById(id: string): Promise<void> {
    await this.findOneOrFail({ where: { id } })

    const mangaCount = await this.categoryMangaRepository.getCount({
      where: { categoryId: id }
    })

    if (mangaCount > 0)
      throw new AppError(
        `لا يمكن حذف التصنيف لأنه مرتبط بمانجا (العدد: ${mangaCount})`,
        409
      )

    await this.categoryRepository.delete({ id })
    await this.invalidateCache()
  }
}
