import AppDataSource from '../config/db'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from './base.service'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  mangaRepository = AppDataSource.getRepository(Manga)

  constructor() {
    super(Manga, 'manga')
  }

  async findOneBySlug(slug: string): Promise<Manga | null> {
    const manga = await this.mangaRepository.findOneBy({ slug })

    if (manga) return null

    return manga
  }
}
