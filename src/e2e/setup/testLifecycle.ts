import { PrismaManager } from '../../adapters/prisma/prisma.manager'
import { cacheService, viewCounter } from '../../config/cache'
import { RedisManager } from '../../config/redisManager'
import { mailWorker } from '../../queue/mail.worker'

afterAll(async () => {
  await mailWorker.close()
  await cacheService.close()
  await viewCounter.close()
  await RedisManager.getInstance().close()
  await PrismaManager.getInstance().disconnect()
})
