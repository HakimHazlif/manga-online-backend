import { Queue } from 'bullmq'
import { IUser } from "../features/user/user.interface"
import { TemplateNames } from "../utils/mail/MailTemplate"
import { RedisManager } from '../config/redisManager'

export interface MailJobData {
  username: string
  email: string
  pendingEmail?: string | null
  token: string
  template: TemplateNames
 
  // ADDED for worker-side rollback: the exact same partial update
  // object the controller used to apply synchronously in its catch
  // block (e.g. `{ passwordResetToken: null, passwordResetExpires: null }`
  // or `{ verificationToken: null }`). The worker applies this BLINDLY
  // on permanent failure — it doesn't need to know which flow this
  // came from, just what to write back.
  userId: string
  resetOnFailure: Partial<IUser>
}

 
export const MAIL_QUEUE_NAME = 'mail'
 
export const mailQueue = new Queue<MailJobData>(MAIL_QUEUE_NAME, {
  connection: RedisManager.getInstance().getConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 }, // 5s, 10s, 20s between retries
    removeOnComplete: { age: 24 * 60 * 60 },
    removeOnFail: { age: 7 * 24 * 60 * 60 }
  }
})