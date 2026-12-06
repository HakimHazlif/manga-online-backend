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
import {
  chapterDirectory,
  MANGA_IMAGES_ROOT,
  MISSING_FILE_CODES,
  moveChapterDirectory,
  removeChapterDirectory,
  removePageFiles,
  writePageImages
} from './utils/pages.file'
import { OrmModule } from '../../core/ports/OrmModule'
import { TransactionRunOptions } from '../../core/ports/transaction'
import { IManga } from '../manga/manga.interface'
import { PageOrderEntryDto } from './page/dto/sync-pages.dto'
import { planPageSync } from './utils/pageSync'

import { ChapterArchive } from './types/chapterArchive'
import { JpegPage } from './types/jpegPage'
import { isPathSegment } from '../../utils/isPathSegment'

// Page writes touch up to 500 rows; the Prisma default timeout is 5 s.
const PAGES_TRANSACTION: TransactionRunOptions = {
  maxWait: 5000,
  timeout: 30000
}

// Moves renumbered pages out of 1..n first, so `@@unique([chapterId, slug])`
// never sees two pages with the same slug inside the transaction.
const SLUG_SHIFT = 1_000_000

export class ChapterService extends BaseService<IChapter> {
  selectChapter: SelectConfig<IChapter>
  constructor(
    protected readonly chapterRepository: IBaseRepository<IChapter>,
    private readonly viewCounter: ViewCounter,
    private readonly ormModule: OrmModule,
    private readonly mangaRepository: IBaseRepository<IManga>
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

  // ---------------------------------------------------------------------------
  // Dashboard management
  // ---------------------------------------------------------------------------

  /** Chapters for the dashboard list, with the manga they belong to. */
  async findManageable(
    filters?: WhereCondition<IChapter>,
    pagination?: PaginationParams,
    sorting?: SortingParams<IChapter>
  ): Promise<[IChapter[], number]> {
    return await this.chapterRepository.findAndCount({
      where: filters,
      select: {
        ...this.selectChapter,
        manga: { id: true, slug: true, name: true }
      },
      take: pagination?.limit || 20,
      skip: pagination?.offset || 0,
      ...(sorting && {
        orderBy: {
          [sorting.sortBy]: sorting.sortOrder
        }
      })
    })
  }

  /** The chapter's pages ordered by slug, without counting a view. */
  async findPages(id: string): Promise<IPage[]> {
    const chapter = await this.findOneBy({
      where: { id },
      select: { id: true },
      include: {
        pages: { select: pageSelector, orderBy: { slug: 'ASC' } }
      }
    })

    return chapter.pages
  }

  /**
   * Creates a chapter and its pages from uploaded images, in order.
   * The files are written before the transaction and removed if it fails.
   */
  async createWithImages(
    data: Partial<IChapter>,
    images: Express.Multer.File[]
  ): Promise<IChapter> {
    // `pages` belongs to the JSON form of this endpoint, not to uploads.
    const { pages: _pages, ...fields } = data
    const { mangaId, slug } = fields

    if (!mangaId || !slug)
      throw new AppError('المانجا ومعرّف الفصل مطلوبان', 400)
    if (images.length === 0)
      throw new AppError('أضف صورة صفحة واحدة على الأقل', 400)

    const mangaSlug = await this.findMangaSlug(mangaId)
    await this.assertSlugAvailable(mangaId, slug)

    const directory = chapterDirectory(mangaSlug, slug)
    const fileNames = await writePageImages(directory, images)

    let chapter: IChapter

    try {
      chapter = await this.ormModule
        .getTransactionManager()
        .run(async (ctx) => {
          const created = await ctx
            .getRepository<IChapter>('chapter')
            .createOne({ data: fields })

          await ctx.getRepository<IPage>('page').createMany({
            data: fileNames.map((image, index) => ({
              chapterId: created.id,
              image,
              slug: index + 1,
              external: false
            }))
          })

          return created
        }, PAGES_TRANSACTION)
    } catch (error) {
      await removePageFiles(directory, fileNames)
      throw error
    }

    await this.invalidateChapterAndPages()

    return chapter
  }

  /**
   * Updates a chapter. A new slug also renames its image folder: the folder
   * moves first, and moves back if the update fails.
   */
  async updateChapter(
    id: string,
    update: Partial<IChapter>
  ): Promise<IChapter> {
    const { slug } = update
    if (slug === undefined) return await this.update({ where: { id }, update })

    const current = await this.findOneBy({
      where: { id },
      select: { id: true, slug: true, mangaId: true },
      include: { manga: { select: { slug: true } } }
    })

    if (slug === current.slug)
      return await this.update({ where: { id }, update })

    await this.assertSlugAvailable(current.mangaId, slug, id)

    const from = chapterDirectory(current.manga.slug, current.slug)
    const to = chapterDirectory(current.manga.slug, slug)

    await moveChapterDirectory(from, to)

    try {
      return await this.update({ where: { id }, update })
    } catch (error) {
      await moveChapterDirectory(to, from).catch((moveError) =>
        console.error('[pages] could not restore the chapter folder', moveError)
      )
      throw error
    }
  }

  /** Deletes a chapter (its pages cascade), then its image folder. */
  async deleteChapter(id: string): Promise<void> {
    const chapter = await this.findOneBy({
      where: { id },
      select: { id: true, slug: true },
      include: { manga: { select: { slug: true } } }
    })

    await this.deleteById(id)
    // The cascade removed page rows without going through PageService.
    await this.cache.invalidate('page')

    let directory: string
    try {
      directory = chapterDirectory(chapter.manga.slug, chapter.slug)
    } catch {
      return // a slug that is not a folder name never had a folder
    }

    await removeChapterDirectory(directory)
  }

  /**
   * Applies a full page order in one transaction: keeps, reorders, removes
   * and adds pages. The result always has slugs `1..n`.
   */
  async syncPages(
    id: string,
    order: PageOrderEntryDto[],
    images: Express.Multer.File[]
  ): Promise<IPage[]> {
    const chapter = await this.findOneBy({
      where: { id },
      select: { id: true, slug: true },
      include: {
        manga: { select: { slug: true } },
        pages: { select: { id: true, slug: true, image: true, external: true } }
      }
    })

    const plan = planPageSync(chapter.pages, order, images.length)
    const directory = chapterDirectory(chapter.manga.slug, chapter.slug)
    const fileNames = await writePageImages(directory, images)

    try {
      await this.ormModule.getTransactionManager().run(async (ctx) => {
        const pages = ctx.getRepository<IPage>('page')

        if (plan.removed.length > 0)
          await pages.delete({
            chapterId: id,
            id: Op.in(plan.removed.map((page) => page.id))
          })

        if (plan.moved.length > 0) {
          await pages.increment({
            where: {
              chapterId: id,
              id: Op.in(plan.moved.map((page) => page.id))
            },
            field: 'slug',
            value: -SLUG_SHIFT
          })

          for (const { id: pageId, slug } of plan.moved)
            await pages.update({ where: { id: pageId }, data: { slug } })
        }

        if (plan.added.length > 0)
          await pages.createMany({
            data: plan.added.map(({ upload, slug }) => ({
              chapterId: id,
              image: fileNames[upload],
              slug,
              external: false
            }))
          })
      }, PAGES_TRANSACTION)
    } catch (error) {
      await removePageFiles(directory, fileNames)
      throw error
    }

    // Only after the commit: a rollback must still find its files.
    await removePageFiles(
      directory,
      plan.removed.flatMap((page) =>
        !page.external && page.image ? [page.image] : []
      )
    )
    await this.invalidateChapterAndPages()

    return await this.findPages(id)
  }

  private async findMangaSlug(mangaId: string): Promise<string> {
    const manga = await this.mangaRepository.findOne({
      where: { id: mangaId },
      select: { id: true, slug: true }
    })

    if (!manga) throw new AppError('لم يتم العثور على المانجا', 404)

    return manga.slug
  }

  /** A chapter slug is unique inside its manga: it names the image folder. */
  private async assertSlugAvailable(
    mangaId: string,
    slug: string,
    exceptId?: string
  ): Promise<void> {
    const existing = await this.chapterRepository.findOne({
      where: { mangaId, slug },
      select: { id: true }
    })

    if (existing && existing.id !== exceptId)
      throw new AppError('يوجد فصل بهذا المعرّف في هذه المانجا', 409)
  }

  private async invalidateChapterAndPages(): Promise<void> {
    await this.cache.invalidate(this.table, 'page')
  }
}
