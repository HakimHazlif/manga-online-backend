import express from 'express'
import { comictypeController } from './comictype.module'
import { setPaginationAndSortation } from '../../middlewares/queries/setPaginationAndSortation.middleware'

const router = express.Router()

router.get(
  '/:id',
  setPaginationAndSortation,
  comictypeController.findComictypeAndManga
) // find all manga that belong to comic type

export default router
