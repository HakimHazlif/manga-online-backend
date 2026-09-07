import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { FindMangaParams } from './dto/find-manga.params'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IManga, MangaStatics } from './manga.interface'
import { BaseService } from '../../core/services/base.service'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { Op } from '../../core/constants/Operators'
import { OrmModule } from '../../core/ports/OrmModule'

export class MangaService extends BaseService<IManga, FindMangaParams> {
  constructor(
    protected readonly mangaRepository: IBaseRepository<IManga>,
    private readonly ormModule: OrmModule
  ) {
    super(mangaRepository, 'manga')
  }

  private async getTotalCount(
    filters?: FindMangaParams,
    search?: string
  ): Promise<number> {
    const query = FindOptionsBuilder.create()

    if (filters) query.where(new QueriesFilter().giveWhere(filters))

    if (search?.trim())
      if (search)
        query.andWhere({
          OR: [
            { name: Op.like(`%${search}%`) },
            { otherNames: Op.like(`%${search}%`) }
          ]
        })

    return await this.repository.getCount(query.build())
  }

  private async getAggregatedData(mangaIds: number[]): Promise<
    Array<
      IManga & {
        rating_score: string
        ratings_count: string
        bookmarks_count: string
        favorites_count: string
      }
    >
  > {
    const subQuery = await this.ormModule.sqlQuery(
      `
      SELECT 
        manga.id                    AS id,
        AVG(r.score)                AS rating_score,
        COUNT(DISTINCT r.id)        AS ratings_count,
        COUNT(DISTINCT b.id)        AS bookmarks_count,
        COUNT(DISTINCT f.id)        AS favorites_count
      FROM manga manga
      LEFT JOIN ratings r   ON manga.id = r.manga_id
      LEFT JOIN bookmarks b ON manga.id = b.manga_id
      LEFT JOIN favorites f ON manga.id = f.manga_id
      WHERE manga.id IN (?)
      GROUP BY manga.id
      `,
      [mangaIds]
    )

    // const ratings = await this.repository.groupBy({
    //   where: { mangaId: Op.in(mangaIds) },
    //   count: { id: true },
    //   average: { score: true }
    // })

    return subQuery
  }

  private async getFilteredSortedAndPaginatedManga(
    filters?: FindMangaParams,
    pagination?: PaginationParams,
    sorting?: SortingParams,
    search?: string
  ): Promise<IManga[]> {
    const query = FindOptionsBuilder.create().relations({
      categories: true
    })

    if (filters) query.where(new QueriesFilter().giveWhere(filters))

    if (search)
      query.andWhere({
        OR: [
          { name: Op.like(`%${search}%`) },
          { otherNames: Op.like(`%${search}%`) }
        ]
      })

    // orderBy
    query
      .orderBy(sorting ? { [sorting.sortBy]: sorting.sortOrder } : {})
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return await this.repository.find(query.build())
  }

  private async mergeMangaStats(
    mangas: IManga[]
  ): Promise<Array<IManga & MangaStatics>> {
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
          ratingScore: parseFloat(stats?.rating_score || '0'),
          ratingsCount: parseInt(stats?.ratings_count || '0')
        },
        bookmarksCount: parseInt(stats?.bookmarks_count || '0'),
        favoritesCount: parseInt(stats?.favorites_count || '0')
      }
    })
  }

  async findAll(
    filters?: FindMangaParams,
    pagination?: PaginationParams,
    sorting?: SortingParams,
    search?: string
  ): Promise<[IManga[], number]> {
    // First, get the count (more efficient without all the joins)
    const totalCount = await this.getTotalCount(filters, search)
    // get filtered, sorted, and paginated manga
    const mangas = await this.getFilteredSortedAndPaginatedManga(
      filters,
      pagination,
      sorting,
      search
    )

    if (mangas.length === 0) {
      return [[], totalCount]
    }

    // Merge the data
    const result = await this.mergeMangaStats(mangas)

    return [mangas, totalCount]
  }

  async findSimilarManga(
    mangaId: number,
    typeId: number | null,
    categoryIds: number[]
  ): Promise<IManga[]> {
    const mangas = await this.ormModule.sqlQuery(
      `
      SELECT m.* FROM manga m
      LEFT JOIN category_manga cm ON cm.manga_id = m.id
      LEFT JOIN category c ON c.id = cm.category_id
      WHERE c.id IN (?)
      AND m.id != ?
      AND m.type_id = ? 
      GROUP BY m.id
      ORDER BY RAND() 
      LIMIT 10;
      `,
      [categoryIds, mangaId, typeId === null ? 1 : typeId]
    )

    if (mangas.length === 0) {
      return []
    }

    return await this.mergeMangaStats(mangas)
  }
}
