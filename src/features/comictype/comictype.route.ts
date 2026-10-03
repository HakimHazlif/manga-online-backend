import express from 'express'
import { comictypeController } from './comictype.module'
import {
  applyPagination,
  applySortingParams
} from '../../middlewares/queries/applyPaginationAndSorting.middleware'
import { SortComictypeParams } from './dtos/sortComictyp.dto'

const router = express.Router()

router.get(
  '/:id',
  applyPagination,
  applySortingParams(SortComictypeParams),
  comictypeController.findComictypeAndManga
) // find all manga that belong to comic type

export default router
