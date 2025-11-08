import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from '../core/base.service'
import { Filter } from '../utils/filter.class'
import { SearchClause } from '../utils/clause.class'
import { FindOptionsWhere, Repository } from 'typeorm'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  constructor(mangaRepository: Repository<Manga>) {
    super(mangaRepository, 'manga')
  }

  private async getTotalCount(
    filters?: FindMangaParams,
    search?: string
  ): Promise<number> {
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

    return await countQuery.getCount()
  }

  private async getAggregatedData(mangaIds?: number[]): Promise<
    Array<
      Manga & {
        rating_score: string
        ratings_count: string
        bookmarks_count: string
        favorites_count: string
      }
    >
  > {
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
      .whereInIds(mangaIds)

    // Get the aggregated data
    return await subQuery.getRawMany()
  }

  private async getFilteredSortedAndPaginatedManga(
    filters?: FindMangaParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    search?: string
  ): Promise<Manga[]> {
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

    return await query.getMany()
  }

  private async mergeMangaStats(mangas: Manga[]): Promise<
    Array<
      Manga & {
        rating: {
          rating_score: number
          ratings_count: number
        }
        bookmarks_count: number
        favorites_count: number
      }
    >
  > {
    const mangaIds: number[] = mangas.map((row) => row.id)

    // Get the aggregated data
    const aggregatedData = await this.getAggregatedData(mangaIds)

    // Create a map for quick lookup
    const aggregatedMap = new Map(aggregatedData.map((row) => [row.id, row]))

    // Merge the data
    return mangas.map((manga) => {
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
  }

  async findAll(
    filters?: FindMangaParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    search?: string
  ): Promise<[Manga[], number]> {
    // First, get the count (more efficient without all the joins)
    const totalCount = await this.getTotalCount(filters, search)
    // get filtered, sorted, and paginated manga
    const mangas = await this.getFilteredSortedAndPaginatedManga(
      filters,
      pagination,
      sortation,
      search
    )

    if (mangas.length === 0) {
      return [[], totalCount]
    }

    // Merge the data
    const result = await this.mergeMangaStats(mangas)

    return [result, totalCount]
  }

  async findSimilarManga(
    mangaId: number,
    typeId: number | null,
    categoryIds: number[]
  ): Promise<Manga[]> {
    const mangas = await this.repository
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

    if (mangas.length === 0) {
      return []
    }

    return await this.mergeMangaStats(mangas)
  }

  async findOneMangaByIdOrSlug({
    id,
    slug
  }: {
    id?: number
    slug?: string
  }): Promise<
    | (Manga & {
        rating: { rating_score: number; ratings_count: number }
        bookmarks_count: number
        favorites_count: number
      })
    | null
  > {
    const query = this.repository
      .createQueryBuilder('manga')
      .leftJoinAndSelect('manga.categories', 'categories')
      .leftJoinAndSelect('manga.status', 'status')

    if (id) {
      query.where('manga.id = :id', { id })
    } else if (slug) {
      query.where('manga.slug = :slug', { slug })
    } else {
      return null
    }

    const manga = await query.getOne()
    if (!manga) return null

    const [enriched] = await this.mergeMangaStats([manga])
    return enriched
  }
}
