import express from 'express'
import { dashboardController } from './dashboard.module'
import { permissionController } from '../permission/permission.module'
import { authController } from '../user/auth/auth.module'
import { validateFilterDto } from '../../middlewares/queries/validateFilterDto.middleware'
import { FindGrowthParams } from './dtos/findGrowthParams'
import { FindParams } from '../../common/filter.params'

const router = express.Router()

router.use(authController.authProtect)

router.get(
  '/stats',
  permissionController.restrictTo('read_dashboard_stats'),
  dashboardController.findStats
)

router.get(
  '/stats/refresh',
  permissionController.restrictTo('read_dashboard_stats'),
  dashboardController.refreshStats
)

router.get(
  '/growth',
  permissionController.restrictTo('read_dashboard_growth'),
  validateFilterDto(FindGrowthParams),
  dashboardController.findGrowth
)

router.get(
  '/growth/refresh',
  permissionController.restrictTo('read_dashboard_growth'),
  validateFilterDto(FindGrowthParams),
  dashboardController.findGrowth
)

router.get(
  '/recent-comments',
  permissionController.restrictTo('read_recent_comments'),
  dashboardController.findRecentComments
)

router.get(
  '/recent-comments/refresh',
  permissionController.restrictTo('read_recent_comments'),
  dashboardController.refreshRecentComments
)

export default router
