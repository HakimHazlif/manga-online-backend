import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from '../core/base.service'
import { Filter } from '../utils/filter.class'
import { SearchClause } from '../utils/clause.class'
import { Repository } from 'typeorm'
import { Category } from '../entities/category.entity'
import { CategoryManga } from '../entities/categoryManga.entity'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  constructor(mangaRepository: Repository<Manga>) {
    super(mangaRepository, 'manga')
  }

  async findAll(
    filters?: FindMangaParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    search?: string
  ): Promise<[Manga[], number]> {
    const query = this.repository
      .createQueryBuilder('manga')

      .leftJoinAndSelect('manga.categories', 'categories')

    // addWhere for each filter
    if (filters) {
      const filterCluase = new Filter(this.table, filters).giveWhereClause()
      filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))
    }

    // search
    if (search?.trim()) {
      const searchClause = new SearchClause(
        this.table as 'manga',
        search
      ).giveWhereClause()
      query.andWhere(searchClause.andWhere, searchClause.value)
    }

    // orderBy
    if (sortation)
      query.orderBy(`${this.table}.${sortation.sortBy}`, sortation.sortOrder)

    // pagination
    if (pagination) query.skip(pagination.offset).take(pagination.limit)

    return query.getManyAndCount()
  }

  async findSimilarManga(
    mangaId: number,
    typeId: number | null,
    categoryIds: number[]
  ): Promise<Manga[]> {
    return await this.repository
      .createQueryBuilder('manga')
      .leftJoin('manga.categories', 'category')
      .where('category.id IN (:...categoryIds)', { categoryIds })
      .andWhere('manga.id != :id AND manga.typeId = :typeId', {
        id: mangaId,
        typeId: typeId === null ? 1 : typeId
      })
      .groupBy('manga.id')
      .orderBy('RAND()')
      .limit(10)
      .getMany()
  }
}
