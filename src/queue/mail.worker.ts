import { Worker, Job } from 'bullmq'
import { MAIL_QUEUE_NAME, MailJobData } from './mail.queue'
import { UserResponseDto } from '../features/user/dto/user-response.dto'
import { MailProcessor } from '../utils/mail/MailProcessor'
import { RedisManager } from '../config/redisManager'
import { userRepository } from '../features/user/user.module'

/**
 * SEPARATE ENTRY POINT — not imported by app.ts/server.ts.
 *
 * Deliberately does NOT import UserComposer/UserService/AuthService or
 * anything else from the HTTP/controller layer — only PrismaManager +
 * PrismaRepositoryAdapter directly. This keeps the worker process lean
 * (fast startup, small dependency graph) since it only ever needs one
 * targeted field update on the rare permanent-failure path, not the
 * full business-logic/validation surface the service layer provides
 * for HTTP requests.
 */

// Constructed once, reused across every job — same singleton pattern
// PrismaManager already uses elsewhere in this codebase.

export const mailWorker = new Worker<MailJobData>(
  MAIL_QUEUE_NAME,
  async (job: Job<MailJobData>) => {
    const { username, email, pendingEmail, token, template } = job.data

    const user = { username, email, pendingEmail } as UserResponseDto

    const processor = new MailProcessor(user, token)
    await processor.sendMail(template)
  },
  {
    connection: RedisManager.getInstance().getConnection(),
    // Tune this against your mail provider's actual send-rate limit
    // (Brevo, in this case) — too high and the provider starts
    // rejecting/throttling sends, which just produces MORE retries and
    // failures, working against the point of this setting.
    concurrency: 5
  }
)
