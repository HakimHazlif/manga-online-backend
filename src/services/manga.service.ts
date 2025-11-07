import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from '../core/base.service'
import { Filter } from '../utils/filter.class'
import { SearchClause } from '../utils/clause.class'
import { Repository } from 'typeorm'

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
      .select('manga')
      .addSelect('AVG(r.score)', 'rating_score')
      .addSelect('COUNT(DISTINCT r.id)', 'ratings_count')
      .addSelect('COUNT(DISTINCT b.id)', 'bookmarks_count')
      .addSelect('COUNT(DISTINCT f.id)', 'favorites_count')

      .leftJoin('ratings', 'r', 'manga.id = r.manga_id')
      .leftJoin('bookmarks', 'b', 'manga.id = b.manga_id')
      .leftJoin('favorites', 'f', 'manga.id = f.manga_id')

      .leftJoin('manga.categories', 'categories')
      .groupBy('manga.id')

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

    const results = await query.getRawAndEntities()
    const entities = results.entities
    const raw = results.raw

    const result = entities.map((m, i) => ({
      ...m,
      rating: {
        rating_score: parseFloat(raw[i].rating_score),
        ratings_count: parseInt(raw[i].ratings_count)
      },
      bookmarks_count: parseInt(raw[i].bookmarks_count),
      favorites_count: parseInt(raw[i].favorites_count)
    }))

    return [result, result.length]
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
