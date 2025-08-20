import { isUppercase } from 'class-validator'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppDataSource from '../config/db'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from './base.service'
import { Chapter } from '../entities/chapter.entity'
import { toSnakeCase } from '../utils/helperFuns'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  mangaRepository = AppDataSource.getRepository(Manga)

  constructor() {
    super(Manga, 'manga')
  }
}
