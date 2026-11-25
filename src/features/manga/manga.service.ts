import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IManga, MangaStatics } from './manga.interface'
import { BaseService } from '../../core/services/base.service'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { Op } from '../../core/constants/Operators'
import { OrmModule } from '../../core/ports/OrmModule'
import { IRating } from '../rating/rating.interface'
import { IBookmark } from '../bookmark/bookmark.interface'
import { IFavorite } from '../favorite/favorite.interface'
import { FilterParams } from '../../common/filter.params'
import { mangaSelector } from '../../adapters/prisma/selectors/manga.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import {
  FindOneOptions,
  FindOptions,
  OrderConfig,
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { IMangaBookmark } from '../bookmark/manga/mangaBookmark.interface'
import { IMangaFavorite } from '../favorite/manga/mangaFavorite.interface'
import { ICategory } from '../category/category.interface'
import { categorySelector } from '../../adapters/prisma/selectors/category.selector'
import AppError from '../../utils/error/AppError'
import { escapeLike } from '../../utils/escapeLike'

// TODO: imporve filter of query parameters, pass a callback. use explicity instead of implicity

export class MangaService extends BaseService<IManga> {
  selectManga: SelectConfig<IManga>
  constructor(
    protected readonly mangaRepository: IBaseRepository<IManga>,
    private readonly categoryRepository: IBaseRepository<ICategory>,
    private readonly ratingRepository: IBaseRepository<IRating>,
    private readonly bookmarkRepository: IBaseRepository<IMangaBookmark>,
    private readonly favoriteRepository: IBaseRepository<IMangaFavorite>
  ) {
    const selectManga: SelectConfig<IManga> = {
      ...mangaSelector,
      ...commonSelector
    }
    super(mangaRepository, selectManga, 'manga')
    this.selectManga = selectManga
  }

  private async getTotalCount(
    filters?: WhereCondition<IManga>,
    search?: string
  ): Promise<number> {
    const query = FindOptionsBuilder.create<IManga>()

    if (filters) query.where(new QueriesFilter().giveWhere(filters))

    if (search?.trim())
      if (search)
        query.andWhere({
          OR: [{ name: Op.ilike(search) }, { otherNames: Op.ilike(search) }]
        })

    return await this.repository.getCount(query.build())
  }

  private async getAggregatedData(mangaIds: string[]): Promise<
    Array<
      IManga & {
        rating_score: string
        ratings_count: string
        bookmarks_count: string
        favorites_count: string
      }
    >
  > {
    // const subQuery = await this.ormModule.sqlQuery(
    //   `
    //   SELECT
    //     manga.id                    AS id,
    //     AVG(r.score)                AS rating_score,
    //     COUNT(DISTINCT r.id)        AS ratings_count,
    //     COUNT(DISTINCT b.id)        AS bookmarks_count,
    //     COUNT(DISTINCT f.id)        AS favorites_count
    //   FROM manga manga
    //   LEFT JOIN ratings r   ON manga.id = r.manga_id
    //   LEFT JOIN bookmarks b ON manga.id = b.manga_id
    //   LEFT JOIN favorites f ON manga.id = f.manga_id
    //   WHERE manga.id IN (?)
    //   GROUP BY manga.id
    //   `,
    //   [mangaIds]
    // )

    const where = { mangaId: Op.in(mangaIds) }
    const groupBy = ['mangaId']

    // TODO: use the same retrieve for chapters (Only bookmark and favorite)
    const [ratingsArr, bookmarksArr, favoritesArr] = (await Promise.all([
      this.ratingRepository.aggregate({
        groupBy,
        where,
        count: { id: { AS: 'ratings_count' } },
        avg: { score: { AS: 'rating_score' } }
      }),
      this.bookmarkRepository.aggregate({
        groupBy,
        where,
        count: { id: { AS: 'bookmarks_count' } }
      }),
      this.favoriteRepository.aggregate({
        groupBy,
        where,
        count: { id: { AS: 'favorites_count' } }
      })
    ])) as [
      Array<{ rating_score: number; ratings_count: number; mangaId: string }>,
      Array<{ bookmarks_count: number; mangaId: string }>,
      Array<{ favorites_count: number; mangaId: string }>
    ]

    const map = new Map<string, Record<string, number>>()

    for (const arr of [ratingsArr, bookmarksArr, favoritesArr]) {
      for (const { mangaId, ...rest } of arr) {
        map.set(mangaId, { ...map.get(mangaId), ...rest })
      }
    }

    return Array.from(map, ([id, stats]) => ({
      id,
      rating_score: String(stats.rating_score ?? 0),
      ratings_count: String(stats.ratings_count ?? 0),
      bookmarks_count: String(stats.bookmarks_count ?? 0),
      favorites_count: String(stats.favorites_count ?? 0)
    })) as Array<
      IManga & {
        rating_score: string
        ratings_count: string
        bookmarks_count: string
        favorites_count: string
      }
    >
  }

  private async getFilteredSortedAndPaginatedManga(
    filters?: WhereCondition<IManga>,
    pagination?: PaginationParams,
    sorting?: SortingParams<IManga>,
    search?: string
  ): Promise<IManga[]> {
    const query = FindOptionsBuilder.create<IManga>().include({
      categories: true
    })

    if (filters) query.where(new QueriesFilter().giveWhere(filters))

    if (search)
      query.andWhere({
        OR: [{ name: Op.ilike(search) }, { otherNames: Op.ilike(search) }]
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
    const mangaIds: string[] = mangas.map((row) => row.id)

    // Get the aggregated data
    const aggregatedData = await this.getAggregatedData(mangaIds)

    // Create a map for quick lookup
    const aggregatedMap = new Map(aggregatedData.map((row) => [row.id, row]))

    // Merge the data
    return Promise.all(
      mangas.map((manga) => {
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
    )
  }

  async findAll(
    filters?: WhereCondition<IManga>,
    pagination?: PaginationParams,
    sorting?: SortingParams<IManga>,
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

    return [result, totalCount]
  }

  async findStats(
    id: string
  ): Promise<MangaStatics & { views: number | null }> {
    const manga = await this.findOneOrFail({ where: { id } })

    const [aggregatedData] = await this.mergeMangaStats([manga])
    const { rating, bookmarksCount, favoritesCount, views } = aggregatedData
    return { rating, bookmarksCount, favoritesCount, views }
  }

  // async readOneBySlug(
  //   slug: string,
  //   find?: Omit<FindOneOptions<IManga>, 'where'>
  // ): Promise<IManga> {
  //   const findOptions = { ...find }
  //   if (findOptions.include)
  //     findOptions.include = this.applyUserSelection(findOptions.include)
  //   const options: FindOneOptions<IManga> = { where: { slug }, ...findOptions }

  //   return await this.cached('one', options, async () => {
  //     const manga = await this.findOneOrFail(options)
  //     const [aggregatedData] = await this.mergeMangaStats([manga])
  //     return aggregatedData
  //   })
  // }

  async findSimilarManga(
    mangaId: string,
    typeId: string | null,
    categoryIds: string[]
  ): Promise<IManga[]> {
    // const mangas = await findSimilarManga({ mangaId, typeId, categoryIds })

    const results = await this.repository.find({
      where: {
        id: Op.not(mangaId),
        typeId,
        categories: {
          some: {
            categoryId: Op.in(categoryIds)
          }
        }
      },
      select: {
        ...mangaSelector,
        ...commonSelector,
        categories: true // converter handle this to return category data instead of categoryManga data
      },
      take: 100
    })

    if (results.length === 0) {
      return []
    }

    const selected = results.sort(() => Math.random() - 0.5).slice(0, 10)

    // const mangas = await this.ormModule.sqlQuery(
    //   `
    //   SELECT m.* FROM manga m
    //   LEFT JOIN category_manga cm ON cm.manga_id = m.id
    //   LEFT JOIN category c ON c.id = cm.category_id
    //   WHERE c.id IN (?)
    //   AND m.id != ?
    //   AND m.type_id = ?
    //   GROUP BY m.id
    //   ORDER BY RAND()
    //   LIMIT 10;
    //   `,
    //   [categoryIds, mangaId, typeId === null ? 1 : typeId]
    // )

    return await this.mergeMangaStats(selected)
  }

  async findMangaByCategoryId(
    { categoryId }: { categoryId: string },
    pagination: PaginationParams,
    orderBy: OrderConfig<IManga>
  ): Promise<[ICategory, number]> {
    const options: FindOptions<IManga> = {
      where: {
        categories: {
          // TODO: some here is dedicted prisma property. find a way to handle many-to-one relationship in converter
          // make sure that tests are passed after update
          some: { categoryId }
        }
      },
      select: {
        ...this.selectManga
      },
      skip: pagination.offset,
      take: pagination.limit,
      orderBy
    }

    return await this.cached('one', options, async () => {
      const category = await this.categoryRepository.findOne({
        where: { id: categoryId },
        select: { ...categorySelector, ...commonSelector }
      })

      if (!category)
        throw new AppError('لم يتم العثور على العنصر المراد تحديثه', 404)

      const [manga, total] = await this.repository.findAndCount(options)

      return [{ ...category, manga }, total]
    })
  }

  async search(
    { name }: { name: string },
    pagination?: PaginationParams,
    sorting?: SortingParams<IManga>
  ): Promise<[IManga[], number]> {
    const where: WhereCondition<IManga> = { name: Op.ilike(escapeLike(name)) }

    return await this.mangaRepository.findAndCount({
      where,
      take: pagination?.limit || 20,
      skip: pagination?.offset || 0,
      ...(sorting && {
        orderBy: {
          [sorting.sortBy]: sorting.sortOrder
        }
      })
    })
  }
}
