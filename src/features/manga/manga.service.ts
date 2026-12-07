import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IManga, MangaStatics } from './manga.interface'
import { BaseService } from '../../core/services/base.service'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { Op } from '../../core/constants/Operators'
import { OrmModule } from '../../core/ports/OrmModule'
import { TransactionContext } from '../../core/ports/transaction'
import { IRating } from '../rating/rating.interface'
import { mangaSelector } from '../../adapters/prisma/selectors/manga.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import {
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
import { IComictype } from '../comictype/comictype.interface'
import { ICategoryManga } from '../category/categoryManga.interface'
import {
  coverPath,
  moveCover,
  publishCover,
  removeFile,
  writeTempCover
} from './util/cover.file'

// TODO: imporve filter of query parameters, pass a callback. use explicity instead of implicity

export class MangaService extends BaseService<IManga> {
  selectManga: SelectConfig<IManga>
  constructor(
    protected readonly mangaRepository: IBaseRepository<IManga>,
    private readonly categoryRepository: IBaseRepository<ICategory>,
    private readonly ratingRepository: IBaseRepository<IRating>,
    private readonly bookmarkRepository: IBaseRepository<IMangaBookmark>,
    private readonly favoriteRepository: IBaseRepository<IMangaFavorite>,
    private readonly ormModule: OrmModule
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

  /**
   * Creates a manga with its category links and optional cover.
   * The cover is written to a temporary file first, moved into place after
   * the commit, and removed if the transaction fails.
   */
  async createWithRelations(
    data: Partial<IManga> & { categoryIds?: string[] },
    cover?: Express.Multer.File
  ): Promise<IManga> {
    const { categoryIds, ...fields } = data
    const slug = fields.slug as string

    await this.assertSlugAvailable(slug)

    const tempCover = cover ? await writeTempCover(slug, cover) : undefined

    let created: IManga

    try {
      created = await this.ormModule
        .getTransactionManager()
        .run(async (ctx) => {
          await this.assertReferences(ctx, fields.typeId, categoryIds)

          const manga = await ctx
            .getRepository<IManga>('manga')
            .createOne({ data: { ...fields, cover: Boolean(cover) } })

          if (categoryIds?.length)
            await ctx
              .getRepository<ICategoryManga>('categoryManga')
              .createMany({
                data: categoryIds.map((categoryId) => ({
                  mangaId: manga.id,
                  categoryId
                }))
              })

          return manga
        })
    } catch (error) {
      if (tempCover) await removeFile(tempCover)
      throw error
    }

    if (tempCover) await this.publishOrDropCover(tempCover, created)

    await this.invalidateCache()

    return await this.findOneById(created.id, { include: { categories: true } })
  }

  /**
   * Updates a manga, replaces its categories when `categoryIds` is given, and
   * replaces or removes its cover (`cover: false`). A new slug also moves the
   * cover file.
   */
  async updateWithRelations(
    id: string,
    data: Partial<IManga> & { categoryIds?: string[] },
    cover?: Express.Multer.File
  ): Promise<IManga> {
    const { categoryIds, ...fields } = data

    const current = await this.findOneOrFail({
      where: { id },
      select: { id: true, slug: true, cover: true }
    })
    const slugChanged =
      fields.slug !== undefined && fields.slug !== current.slug
    const slug = slugChanged ? (fields.slug as string) : current.slug

    if (slugChanged) await this.assertSlugAvailable(slug)

    const removeCover = !cover && fields.cover === false
    if (cover) fields.cover = true

    const tempCover = cover ? await writeTempCover(slug, cover) : undefined

    try {
      await this.ormModule.getTransactionManager().run(async (ctx) => {
        await this.assertReferences(ctx, fields.typeId, categoryIds)

        if (Object.keys(fields).length > 0)
          await ctx.getRepository<IManga>('manga').update({
            where: { id },
            data: fields
          })

        if (categoryIds !== undefined) {
          const links = ctx.getRepository<ICategoryManga>('categoryManga')

          await links.delete({ mangaId: id })

          if (categoryIds.length > 0)
            await links.createMany({
              data: categoryIds.map((categoryId) => ({
                mangaId: id,
                categoryId
              }))
            })
        }
      })
    } catch (error) {
      if (tempCover) await removeFile(tempCover)
      throw error
    }

    // Files change only after the commit: a rollback must keep the old cover.
    if (tempCover) {
      await this.publishOrDropCover(tempCover, { id, slug })
      if (slugChanged) await removeFile(coverPath(current.slug))
    } else if (removeCover) {
      await removeFile(coverPath(current.slug))
    } else if (slugChanged) {
      await moveCover(current.slug, slug)
    }

    await this.invalidateCache()

    return await this.findOneById(id, { include: { categories: true } })
  }

  private async assertSlugAvailable(slug: string): Promise<void> {
    const existing = await this.repository.findOne({
      where: { slug },
      select: { id: true }
    })

    if (existing) throw new AppError('يوجد مانجا بهذا المعرّف مسبقا', 409)
  }

  /** The type and every category must already exist. */
  private async assertReferences(
    ctx: TransactionContext,
    typeId?: string | null,
    categoryIds?: string[]
  ): Promise<void> {
    if (typeId) {
      const type = await ctx
        .getRepository<IComictype>('comictype')
        .findOne({ where: { id: typeId }, select: { id: true } })

      if (!type) throw new AppError('نوع المانجا غير موجود', 400)
    }

    if (categoryIds?.length) {
      const found = await ctx.getRepository<ICategory>('category').find({
        where: { id: Op.in(categoryIds) },
        select: { id: true }
      })

      if (found.length !== new Set(categoryIds).size)
        throw new AppError('أحد التصنيفات المحددة غير موجود', 400)
    }
  }

  /**
   * Moves the converted cover into place. If that fails after the commit,
   * the manga no longer claims a cover it does not have.
   */
  private async publishOrDropCover(
    tempCover: string,
    manga: Pick<IManga, 'id' | 'slug'>
  ): Promise<void> {
    try {
      await publishCover(tempCover, manga.slug)
    } catch (error) {
      console.warn(`[cover] could not publish cover of ${manga.slug}`, error)
      await removeFile(tempCover)
      await this.repository.update({
        where: { id: manga.id },
        data: { cover: false }
      })
    }
  }
}
