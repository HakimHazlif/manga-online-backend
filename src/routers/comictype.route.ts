import express from 'express'
import { comictypeController } from '../config/instances'
import { setPaginationSortation } from '../middlewares/query.middleware'

const router = express.Router()

router.get(
  '/:id',
  setPaginationSortation,
  comictypeController.findComictypeAndManga
) // find all manga that belong to comic type

export default router
