import express from 'express'
import { setPaginationSortation } from '../middlewares/query.middleware'
import { comictypeController } from '../modules/comictype.module'

const router = express.Router()

router.get(
  '/:id',
  setPaginationSortation,
  comictypeController.findComictypeAndManga
) // find all manga that belong to comic type

export default router
