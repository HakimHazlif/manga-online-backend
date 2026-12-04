import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IChapter } from './chapter.interface'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { BaseService } from '../../core/services/base.service'
import {
  OrderConfig,
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { chapterSelector } from '../../adapters/prisma/selectors/chapter.selector'
import { pageSelector } from '../../adapters/prisma/selectors/page.selector'
import { Op } from '../../core/constants/Operators'
import { ViewCounter } from '../../core/cache/viewCounter'
import { escapeLike } from '../../utils/escapeLike'
import path from 'path'
import { Readable } from 'stream'
import AppError from '../../utils/error/AppError'
import archiver, { Archiver } from 'archiver'
import { once } from 'events'
import { IPage } from './page/page.interface'
import { readFile } from 'fs/promises'
import sharp from 'sharp'
import { MANGA_IMAGES_ROOT, MISSING_FILE_CODES } from './utils/pages.file'
import { ChapterArchive } from './types/chapterArchive'
import { JpegPage } from './types/jpegPage'
import { isPathSegment } from '../../utils/isPathSegment'

export class ChapterService extends BaseService<IChapter> {
  selectChapter: SelectConfig<IChapter>
  constructor(
    protected readonly chapterRepository: IBaseRepository<IChapter>,
    private readonly viewCounter: ViewCounter
  ) {
    const selectChapter: SelectConfig<IChapter> = {
      ...commonSelector,
      ...chapterSelector
    }
    super(chapterRepository, selectChapter, 'chapter')
    this.selectChapter = selectChapter
  }

  async countView(id: string, viewer: string): Promise<Boolean> {
    if (!(await this.viewCounter.shouldCount(`chapter:${id}`, viewer)))
      return false

    try {
      await this.incrementBy({ where: { id }, field: 'views', value: 1 })
      return true
    } catch (error) {
      console.error('[views] could not increment the chapter views', error)
      return false
    }
  }

  async search(
    { name }: { name: string },
    pagination?: PaginationParams,
    sorting?: SortingParams<IChapter>
  ): Promise<[IChapter[], number]> {
    const where: WhereCondition<IChapter> = { name: Op.ilike(escapeLike(name)) }

    return await this.chapterRepository.findAndCount({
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

  async findBySlug(slug: string, mangaId: string) {
    const selectChapterWithPages: SelectConfig<IChapter> = {
      ...this.selectChapter,
      pages: { ...pageSelector, ...commonSelector }
    }

    const options = FindOptionsBuilder.create<IChapter>()
      .where({ slug, mangaId })
      .select(selectChapterWithPages)
      .build()

    const item = await this.findOneOrFail(options)

    const { nextSlug, prevSlug } = await this.findPrevNextSlugs(
      item.number,
      mangaId
    )

    return {
      ...item,
      nextSlug,
      prevSlug
    }
  }

  private async findPrevNextSlugs(
    currentChpter: number,
    mangaId: string
  ): Promise<{ nextSlug: string | null; prevSlug: string | null }> {
    const [prevSlug, nextSlug] = await this.getSlugs(currentChpter, mangaId)

    return {
      prevSlug,
      nextSlug
    }
  }

  private async getSlugs(
    currentChapter: number,
    mangaId: string
  ): Promise<[string | null, string | null]> {
    const [prev, next] = await Promise.all([
      this.chapterRepository.find({
        select: { id: true, slug: true, number: true },
        where: { mangaId, number: Op.lessThan(currentChapter) },
        orderBy: { number: 'DESC' },
        take: 1
      }),
      this.chapterRepository.find({
        select: { id: true, slug: true, number: true },
        where: { mangaId, number: Op.greatThan(currentChapter) },
        orderBy: { number: 'ASC' },
        take: 1
      })
    ])

    return [prev[0]?.slug || null, next[0]?.slug || null]
  }

  async findAllChapters(mangaId: string): Promise<IChapter[]> {
    return await this.chapterRepository.find({
      select: this.selectChapter,
      where: { mangaId },
      orderBy: { number: 'ASC' }
    })

    // const result = await this.ormModule.sqlQuery(
    //   `
    //     SELECT * FROM chapter c
    //     WHERE c.manga_id = ?
    //     ORDER BY CAST(c.number AS UNSIGNED) ASC
    //   `,
    //   [mangaId]
    // )

    // return camelizeSqlResult(result)
  }

  async createPagesArchive(id: string): Promise<ChapterArchive> {
    const chapter = await this.findOneBy({
      where: { id },
      select: { slug: true },
      include: {
        manga: { select: { slug: true } },
        pages: {
          select: { slug: true, image: true, external: true },
          orderBy: { slug: 'ASC' }
        }
      }
    })

    const noPages = new AppError(
      'لا توجد صفحات قابلة للتحميل في هذا الفصل',
      404
    )
    const mangaSlug = chapter.manga.slug

    if (!isPathSegment(mangaSlug) || !isPathSegment(chapter.slug)) throw noPages

    const pages = this.readJpegPages(
      path.join(MANGA_IMAGES_ROOT, mangaSlug, chapter.slug),
      chapter.pages
    )

    // Read the first page now: an error can only be reported before streaming.
    const first = await pages.next()
    if (first.done) throw noPages

    // JPEG data is already compressed, so the entries are only stored.
    const archive = archiver('zip', { store: true })

    this.writeArchive(archive, chapter.slug, first.value, pages).catch(
      (error) => archive.destroy(error)
    )

    return {
      fileName: `${mangaSlug}-${chapter.slug}.zip`,
      stream: archive
    }
  }

  /** Appends one page at a time, so only one page is held in memory. */
  private async writeArchive(
    archive: Archiver,
    folder: string,
    first: JpegPage,
    rest: AsyncGenerator<JpegPage>
  ): Promise<void> {
    const append = async ({ name, data }: JpegPage) => {
      const written = once(archive, 'entry')
      archive.append(data, { name: `${folder}/${name}` })
      await written
    }

    await append(first)

    for await (const page of rest) {
      if (archive.destroyed) return
      await append(page)
    }

    await archive.finalize()
  }

  private async *readJpegPages(
    directory: string,
    pages: IPage[]
  ): AsyncGenerator<JpegPage> {
    for (const page of pages) {
      if (page.external || !page.image) continue

      // Only the file name is used: a stored path cannot leave the chapter folder.
      const file = path.join(directory, path.basename(page.image))
      const data = await this.readAsJpeg(file)

      if (data)
        yield { name: `${String(page.slug).padStart(3, '0')}.jpg`, data }
    }
  }

  private async readAsJpeg(file: string): Promise<Buffer | null> {
    let source: Buffer

    try {
      source = await readFile(file)
    } catch (error) {
      const { code } = error as NodeJS.ErrnoException
      if (code && MISSING_FILE_CODES.has(code)) return null
      throw error
    }

    try {
      const image = sharp(source)
      const { format } = await image.metadata()

      // A JPEG is added as it is, to avoid losing quality.
      if (format === 'jpeg') return source

      return await image
        .rotate()
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 90 })
        .toBuffer()
    } catch (error) {
      console.warn(`[download] skipped an unreadable image: ${file}`, error)
      return null
    }
  }
}
