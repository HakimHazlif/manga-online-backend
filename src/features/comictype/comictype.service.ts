import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import AppError from '../../utils/error/AppError'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IComictype } from './comictype.interface'
import { IManga } from '../manga/manga.interface'
import { BaseService } from '../../core/services/base.service'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { toSnakeCase } from '../../utils/helperFuns'

export class ComictypeService extends BaseService<IComictype> {
  constructor(
    protected readonly comictypeRepository: IBaseRepository<IComictype>,
    private readonly mangaRepository: IBaseRepository<IManga>
  ) {
    super(comictypeRepository, 'comictype')
  }

  async findComictypeAndManga(
    id: number,
    pagination: PaginationParams,
    sortation: SortationParams
  ): Promise<[IComictype, number]> {
    const comictype = await this.repository.findOneBy({ id })

    if (!comictype) throw new AppError(`The item with ID ${id} not found`, 404)

    const query = FindOptionsBuilder.create()
      .where({
        typeId: id
      })
      .orderBy({ [sortation.sortBy]: sortation.sortOrder })
      .skip(pagination.offset)
      .take(pagination.limit)
      .build()

    const [manga, total] = await this.mangaRepository.findAndCount(query)

    return [{ ...comictype, manga }, total]
  }
}
