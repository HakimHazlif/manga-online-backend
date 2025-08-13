import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from './base.service'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  constructor() {
    super(Manga, 'manga')
  }
}
