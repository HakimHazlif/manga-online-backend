import { BaseController } from './handleFactory'
import { MangaService } from '../services/manga.service'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'

export class MangaController extends BaseController<
  Manga,
  MangaService,
  FindMangaParams
> {
  mangaService = new MangaService()

  constructor() {
    super(new MangaService())
  }

  getMangaBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const manga = await this.mangaService.findMangaBySlug(slug)

    if (!manga)
      return next(new AppError(`The item with slug ${slug} not found`, 404))

    res.status(200).json({
      status: 'success',
      data: {
        result: manga
      }
    })
  })

  getMangaByCategory = catchAsync(async (req, res, next) => {
    const { categoryId } = req.params

    const page = Number(req.query.page)
    const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
    const pagination: PaginationParams = {
      offset,
      limit: req.query.limit ? Number(req.query.limit) : 20
    }
    const { sortBy, sortOrder } = req.query
    const sortation: SortationParams = {
      sortBy: sortBy ? String(sortBy) : 'createdAt',
      sortOrder:
        sortOrder === 'ASC' || sortOrder === 'DESC' ? sortOrder : 'DESC'
    }

    const [results, total] = await this.mangaService.findMangaByGategory(
      Number(categoryId),
      pagination,
      sortation
    )

    res.status(200).json({
      status: 'success',
      data: {
        results,
        page: offset === 0 ? 1 : offset / 20 + 1,
        resultsNumber: results?.length || 0,
        pages: pagination.limit > 0 ? Math.ceil(total / pagination.limit) : 0,
        total
      }
    })
  })
}

// // export const getMangaByCategory = populateRelatedIds({
// //   relationTable: 'category_manga',
// //   whereClause: 'WHERE category_id = ?',
// //   requiredTable: 'manga',
// //   mainProperty: 'manga_id',
// //   errorMessage: 'No manga found in this category'
// // })

// export const getMangaByCategory = getOneToOne({
//   Model: CategoryMangaReference,
//   otherTable: 'manga',
//   joinOn: 'manga.id = category_manga.manga_id',
//   modelCols: '',
//   joinedCols: '*',
//   sortBy: 'manga.id'
// })

// export const getMostViewedManga = catchAsync(async (req, res, next) => {
//   const [manga] = await pool.query(
//     `
//       SELECT * FROM manga
//       ORDER BY views DESC
//       LIMIT 20;
//     `
//   )

//   if (!manga || (Array.isArray(manga) && manga.length === 0))
//     return next(new AppError('Manga data not found', 404))

//   res.status(200).json({
//     status: 'success',
//     data: {
//       manga
//     }
//   })
// })

// export const getHotManga = catchAsync(async (req, res, next) => {
//   const [manga] = await pool.query(
//     `
//       SELECT * FROM manga
//       WHERE hot = ?
//       ORDER BY updated_at DESC
//       LIMIT 20;
//     `,
//     [1]
//   )

//   if (!manga || (Array.isArray(manga) && manga.length === 0))
//     return next(new AppError('Manga data not found', 404))

//   res.status(200).json({
//     status: 'success',
//     data: {
//       manga
//     }
//   })
// })

// export const getSearchedManga = catchAsync(async (req, res, next) => {
//   const { search } = req.body

//   const [results] = await pool.query<RowDataPacket[]>(
//     `
//       SELECT id, slug, name, releaseDate, otherNames, cover FROM manga
//       WHERE name LIKE ? OR otherNames LIKE ?
//       LIMIT 20 OFFSET 0
//     `,
//     [`%${search}%`, `%${search}%`]
//   )

//   res.status(200).json({
//     status: 'success',
//     data: {
//       manga: results ?? []
//     },
//     results: results?.length || 0
//   })
// })

// export const addManga = addOne(Manga, 'manga')
// export const updateManga = updateOne(Manga, 'manga')
// export const deleteManga = deleteOne(Manga, 'manga')
