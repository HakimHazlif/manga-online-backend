import express from 'express'
import { comictypeController } from './comictype.module'
import { applyPaginationAndSorting } from '../../middlewares/queries/applyPaginationAndSorting.middleware'

const router = express.Router()

router.get(
  '/:id',
  applyPaginationAndSorting,
  comictypeController.findComictypeAndManga
) // find all manga that belong to comic type

export default router
