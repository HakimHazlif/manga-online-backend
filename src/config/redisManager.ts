import { configController } from './instances'
import {Redis} from 'ioredis'

export class RedisManager {
  private static instance: RedisManager | undefined
  private readonly connection: Redis

  private constructor() {
    this.connection = new Redis(configController.redisUrl, {
      // Required by BullMQ specifically — it manages its own
      // retry/backoff and expects this disabled on the connection
      // it's given, or its internal retry logic conflicts with ioredis's.
      maxRetriesPerRequest: null
    })
  }

  static getInstance(): RedisManager {
    if (!RedisManager.instance) {
      RedisManager.instance = new RedisManager()
    }
    return RedisManager.instance
  }

  getConnection(): Redis {
    return this.connection
  }

  async close(): Promise<void> {
    await this.connection.quit()
  }
}
