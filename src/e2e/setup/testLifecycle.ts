import { PrismaManager } from '../../adapters/prisma/prisma.manager'
import { RedisManager } from '../../config/redisManager'
import { mailWorker } from '../../queue/mail.worker'

afterAll(async () => {
  await mailWorker.close()
  await RedisManager.getInstance().close()
  await PrismaManager.getInstance().disconnect()
})
