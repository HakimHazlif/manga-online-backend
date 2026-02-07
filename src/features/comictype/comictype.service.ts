import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { Comictype } from '../../adapters/typeorm/entities/comictype.entity'
import AppError from '../../utils/error/AppError'
import {
  IBaseRepository,
  RepositoryConfig
} from '../../core/ports/BaseRepository'
import { IComictype } from './comictype.interface'
import { IManga } from '../manga/manga.interface'
import { BaseService } from '../../core/services/base.service'

export class ComictypeService extends BaseService<IComictype> {
  constructor(
    protected readonly comictypeRepository: IBaseRepository<
      IComictype,
      RepositoryConfig
    >,
    private readonly mangaRepository: IBaseRepository<IManga, RepositoryConfig>
  ) {
    super(comictypeRepository, 'comictype')
  }

  async findComictypeAndManga(
    id: number,
    pagination: PaginationParams,
    sortation: SortationParams
  ): Promise<[Comictype, number]> {
    const comictype = await this.repository.findOneBy({ id })

    if (!comictype) throw new AppError(`The item with ID ${id} not found`, 404)

    const query = this.mangaRepository
      .createQueryBuilder('m')
      .where('m.type_id = :id', { id })
      .orderBy(sortation.sortBy, sortation.sortOrder)
      .skip(pagination.offset)
      .take(pagination.limit)

    const [manga, total] = await query.getManyAndCount()

    return [{ ...comictype, manga }, total]
  }
}
