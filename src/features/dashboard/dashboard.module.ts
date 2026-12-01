import { prisma } from '../../adapters/prisma/prisma'
import { DashboardController } from './dashboar.controller'
import { DashboardService } from './dashboard.service'

export const dashboardService = new DashboardService(prisma)
export const dashboardController = new DashboardController(dashboardService)
