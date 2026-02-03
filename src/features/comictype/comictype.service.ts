import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { AppDataSource } from '../../config/db'
import { Comictype } from '../../entities/comictype.entity'
import { Manga } from '../../entities/manga.entity'
import AppError from '../../utils/appError.class'
import { BaseService } from '../../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../../types/base.repository'
import { IComictype } from './comictype.interface'

export class ComictypeService extends BaseService<IComictype> {
  constructor(
    protected readonly comictypeRepository: IBaseRepository<
      IComictype,
      RepositoryConfig
    >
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

    const query = AppDataSource.getRepository(Manga)
      .createQueryBuilder('m')
      .where('m.type_id = :id', { id })
      .orderBy(sortation.sortBy, sortation.sortOrder)
      .skip(pagination.offset)
      .take(pagination.limit)

    const [manga, total] = await query.getManyAndCount()

    return [{ ...comictype, manga }, total]
  }
}
