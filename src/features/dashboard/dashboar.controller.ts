import { WhereCondition } from '../../core/ports/RepositoryOptions'
import catchAsync from '../../utils/catchAsync'
import { OkResponse } from '../../utils/response/OkResponse'
import { DashboardService } from './dashboard.service'

export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  findStats = catchAsync(async (req, res, next) => {
    const stats = await this.dashboardService.getCachedStats()

    new OkResponse(res, stats).send()
  })

  refreshStats = catchAsync(async (req, res, next) => {
    const stats = await this.dashboardService.refreshStats()

    new OkResponse(res, stats).send()
  })

  findGrowth = catchAsync(async (req, res, next) => {
    const { months }: WhereCondition<{ months: number }> =
      res.locals.filterQueries

    const growth = await this.dashboardService.getCachedGrowth(months)
    new OkResponse(res, growth).send()
  })

  refreshGrowth = catchAsync(async (req, res, next) => {
    const { months }: WhereCondition<{ months: number }> =
      res.locals.filterQueries

    const growth = await this.dashboardService.refreshGrowth(months)
    new OkResponse(res, growth).send()
  })

  findRecentComments = catchAsync(async (req, res, next) => {
    const recentComments = await this.dashboardService.getCachedRecentComments()

    new OkResponse(res, recentComments).send()
  })

  refreshRecentComments = catchAsync(async (req, res, next) => {
    const recentComments = await this.dashboardService.refreshRecentComments()

    new OkResponse(res, recentComments).send()
  })
}
