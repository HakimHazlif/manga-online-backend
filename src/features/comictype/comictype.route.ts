import express from 'express'
import { comictypeController } from './comictype.module'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { commonSortingParams } from '../../common/sorting.params'

const router = express.Router()

router.get(
  '/:id',
  applyPagination,
  applySortingParams(commonSortingParams),
  comictypeController.findComictypeAndManga
) // find all manga that belong to comic type

export default router
