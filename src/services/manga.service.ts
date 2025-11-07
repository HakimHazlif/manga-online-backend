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
    // First, get the count (more efficient without all the joins)
    const countQuery = this.repository.createQueryBuilder('manga')

    if (filters) {
      const filterClause = new Filter(this.table, filters).giveWhereClause()
      filterClause.forEach((flt) => countQuery.andWhere(flt.where, flt.value))
    }

    if (search?.trim()) {
      const searchClause = new SearchClause(
        this.table as 'manga',
        search
      ).giveWhereClause()
      countQuery.andWhere(searchClause.andWhere, searchClause.value)
    }

    const totalCount = await countQuery.getCount()

    // Main query - build subquery for aggregations
    const subQuery = this.repository
      .createQueryBuilder('manga')
      .select('manga.id', 'id')
      .addSelect('AVG(r.score)', 'rating_score')
      .addSelect('COUNT(DISTINCT r.id)', 'ratings_count')
      .addSelect('COUNT(DISTINCT b.id)', 'bookmarks_count')
      .addSelect('COUNT(DISTINCT f.id)', 'favorites_count')
      .leftJoin('ratings', 'r', 'manga.id = r.manga_id')
      .leftJoin('bookmarks', 'b', 'manga.id = b.manga_id')
      .leftJoin('favorites', 'f', 'manga.id = f.manga_id')
      .groupBy('manga.id')

    // Apply filters to subquery
    if (filters) {
      const filterClause = new Filter(this.table, filters).giveWhereClause()
      filterClause.forEach((flt) => subQuery.andWhere(flt.where, flt.value))
    }

    if (search?.trim()) {
      const searchClause = new SearchClause(
        this.table as 'manga',
        search
      ).giveWhereClause()
      subQuery.andWhere(searchClause.andWhere, searchClause.value)
    }

    // Apply sorting and pagination to subquery
    if (sortation)
      subQuery.orderBy(`manga.${sortation.sortBy}`, sortation.sortOrder)

    if (pagination) subQuery.offset(pagination.offset).limit(pagination.limit)

    // Get the aggregated data
    const aggregatedData = await subQuery.getRawMany()

    if (aggregatedData.length === 0) {
      return [[], totalCount]
    }

    const mangaIds = aggregatedData.map((row) => row.id)

    // Now fetch the full manga entities with categories in one go
    const mangas = await this.repository
      .createQueryBuilder('manga')
      .leftJoinAndSelect('manga.categories', 'categories')
      .whereInIds(mangaIds)
      .getMany()

    // Create a map for quick lookup
    const aggregatedMap = new Map(aggregatedData.map((row) => [row.id, row]))

    // Merge the data
    const result = mangas.map((manga) => {
      const stats = aggregatedMap.get(manga.id)
      return {
        ...manga,
        rating: {
          rating_score: parseFloat(stats?.rating_score || '0'),
          ratings_count: parseInt(stats?.ratings_count || '0')
        },
        bookmarks_count: parseInt(stats?.bookmarks_count || '0'),
        favorites_count: parseInt(stats?.favorites_count || '0')
      }
    })

    return [result, totalCount]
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
