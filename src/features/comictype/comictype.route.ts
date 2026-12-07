import express from 'express'
import { comictypeController } from './comictype.module'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { commonSortingParams } from '../../common/sorting.params'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { FindComictypeParams } from './dtos/find-comictype.params'
import { comictypeSortingParams } from './dtos/sortComictyp.dto'

const router = express.Router()

// Public list, used by forms to pick an existing type.
router.get(
  '/',
  validateFilterDto(FindComictypeParams),
  applyPagination,
  applySortingParams(comictypeSortingParams),
  comictypeController.findAll
)

router.get(
  '/:id',
  applyPagination,
  applySortingParams(commonSortingParams),
  comictypeController.findComictypeAndManga
) // find all manga that belong to comic type

export default router
