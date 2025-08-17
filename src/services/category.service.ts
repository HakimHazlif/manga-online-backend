import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { FindCategoryParams } from '../dtos/category/find-category.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Category } from '../entities/category.entity'
import { BaseService } from './base.service'

export class CategoryService extends BaseService<Category, FindCategoryParams> {
  constructor() {
    super(Category, 'category')
  }

  // findMangaById(
  //   id: number,
  //   filters: FindMangaParams,
  //   pagination: PaginationParams,
  //   sortation: SortationParams
  // ) {
  //   const query = this.repository
  //     .createQueryBuilder('category')
  //     .where('category.manga', 'manga')

  //   const filtersQuery = { ...filters }

  //   // addWhere for each filter
  //   Object.entries(filtersQuery).forEach(([key, value]) => {
  //     const match = key.match(/^([^\[]+)\[([^\]]+)\]$/) // from query like name[ne]=, releaseDate[gte]=2010

  //     const realKey = match ? match[1] : key
  //     const op = match ? this.operatorsMap.get(match[2]) : '='

  //     if (op === 'IN') {
  //       query.andWhere(`manga.${realKey} ${op} (:...${realKey})`, {
  //         [realKey]: value.split(',')
  //       })
  //     } else if (op === 'LIKE') {
  //       query.andWhere(`manga.${realKey} ${op} :${realKey}`, {
  //         [realKey]: `%${value}%`
  //       })
  //     } else {
  //       query.andWhere(`manga.${realKey} ${op} :${realKey}`, {
  //         [realKey]: value
  //       })
  //     }
  //   })

  //   // // search
  //   // if (
  //   //   (search?.trim() && this.table === 'manga') ||
  //   //   (search?.trim() && this.table === 'chapter')
  //   // ) {
  //   //   query.andWhere(
  //   //     `manga.name LIKE :search ${
  //   //       this.table === 'manga'
  //   //         ? `OR manga.otherNames LIKE :search`
  //   //         : ''
  //   //     }`,
  //   //     { search: `%${search}%` }
  //   //   )
  //   // }

  //   // orderBy
  //   query.orderBy(`manga.${sortation.sortBy}`, sortation.sortOrder)

  //   // pagination
  //   query.skip(pagination.offset).take(pagination.limit)
  // }
}
