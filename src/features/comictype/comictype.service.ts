import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import AppError from '../../utils/error/AppError'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IComictype } from './comictype.interface'
import { IManga } from '../manga/manga.interface'
import { BaseService } from '../../core/services/base.service'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { comictypeSelector } from '../../adapters/prisma/selectors/comictype.selector'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'

export class ComictypeService extends BaseService<IComictype> {
  constructor(
    protected readonly comictypeRepository: IBaseRepository<IComictype>,
    private readonly mangaRepository: IBaseRepository<IManga>
  ) {
    const selectComictype = {
      ...commonSelector,
      ...comictypeSelector
    }
    super(comictypeRepository, selectComictype, 'comictype')
  }

  async findComictypeAndManga(
    id: string,
    pagination: PaginationParams,
    sorting: SortingParams<IComictype>
  ): Promise<[IComictype, number]> {
    const comictype = await this.repository.findOneBy({ id })

    if (!comictype) throw new AppError(`The item with ID ${id} not found`, 404)

    const query = FindOptionsBuilder.create<IManga>()
      .where({
        typeId: id
      })
      .orderBy({ [sorting.sortBy]: sorting.sortOrder })
      .skip(pagination.offset)
      .take(pagination.limit)
      .build()

    const [manga, total] = await this.mangaRepository.findAndCount(query)

    return [{ ...comictype, manga }, total]
  }
}
