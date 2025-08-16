import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { FindChapterParams } from '../dtos/chapter/find-chapter.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Chapter } from '../entities/chapter.entity'
import { BaseService } from './base.service'

export class ChapterService extends BaseService<Chapter, FindMangaParams> {
  constructor() {
    super(Chapter, 'chapter')
  }

  // async findManyByMangaId(
  //   mangaId: number,
  //   filters: FindChapterParams,
  //   pagination: PaginationParams,
  //   sortation: SortationParams
  // ): Promise<[Chapter[], number]> {
  //   const query = this.repository
  //     .createQueryBuilder('chapter')
  //     // .select('chapter.*')
  //     // .innerJoin('manga', 'manga', 'manga.id = chapter.manga_id')
  //     .where('chapter.mangaId = :mangaId', { mangaId })

  //   Object.entries(filters).forEach(([key, value]) => {
  //     const match = key.match(/^([^\[]+)\[([^\]]+)\]$/) // from query like name[ne], releaseDate=[gte]2010

  //     const realKey = match ? match[1] : key
  //     const op = match ? this.operatorsMap.get(match[2]) : '='

  //     if (op === 'IN') {
  //       query.andWhere(`${this.table}.${realKey} ${op} (:...${realKey})`, {
  //         [realKey]: value.split(',')
  //       })
  //     } else if (op === 'LIKE') {
  //       query.andWhere(`${this.table}.${realKey} ${op} :${realKey}`, {
  //         [realKey]: `%${value}%`
  //       })
  //     } else {
  //       query.andWhere(`${this.table}.${realKey} ${op} :${realKey}`, {
  //         [realKey]: value
  //       })
  //     }
  //   })

  //   query
  //     .orderBy(`${this.table}.${sortation.sortBy}`, sortation.sortOrder)
  //     .skip(pagination.offset)
  //     .take(pagination.limit)

  //   return await query.getManyAndCount()
  // }
}
