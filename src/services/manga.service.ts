import { isUppercase } from 'class-validator'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppDataSource from '../config/db'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from './base.service'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  mangaRepository = AppDataSource.getRepository(Manga)

  constructor() {
    super(Manga, 'manga')
  }

  async findMangaBySlug(slug: string): Promise<Manga | null> {
    const manga = await this.mangaRepository.findOneBy({ slug })

    if (!manga) return null

    return manga
  }

  async findMangaByGategory(
    categoryId: number,
    pagination: PaginationParams,
    sortation: SortationParams
  ): Promise<[Manga[], number]> {
    sortation.sortBy = sortation.sortBy
      .split('')
      .map((letter) => {
        if (isUppercase(letter)) return `_${letter.toLowerCase()}`
        else return letter
      })
      .join('')

    const rawData = (await AppDataSource.query(
      `
        SELECT manga.* FROM category_manga cm
        JOIN manga ON cm.manga_id = manga.id
        WHERE cm.category_id = ?
        ORDER BY manga.${sortation.sortBy} ${sortation.sortOrder}
        LIMIT ? OFFSET ?
      `,
      [categoryId, pagination.limit, pagination.offset]
    )) as Manga[]

    const count = await AppDataSource.query(
      `
        SELECT COUNT(*) AS total FROM category_manga cm
        JOIN manga ON cm.manga_id = manga.id
        WHERE cm.category_id = ?
      `,
      [categoryId]
    )

    return [rawData, Number(count[0].total)]
  }
}
