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

const worker = new Worker<MailJobData>(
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


worker.on('completed', job => {
    console.log(`Mail job ${job.id} completed (${job.data.template})`)
})

worker.on('failed', async (job, err) => {
    if (!job) return

    const maxAttempts = job.opts.attempts ?? 1
    const isFinalAttempt = job.attemptsMade >= maxAttempts

    console.error(`Mail job ${job.id} failed (attempt ${job.attemptsMade}/${maxAttempts}, ${job.data.template}):`, err)

    // Still has retries queued — do NOT roll back yet, a later attempt
    // may still succeed.
    if (!isFinalAttempt) return

    try {
        await userRepository.update({
            where: {id: job.data.userId},
            data: job.data.resetOnFailure
        })
        console.log(`Rolled back token for user ${job.data.userId} after permanent mail failure`)
    } catch (rollbackError) {
        // Worst case here is identical to the "simple" version's behavior:
        // the token sits unused until it naturally expires. Not silently
        // swallowed — logged for investigation, but not re-thrown, since
        // there's no request left to propagate to.
        console.error(
        `Failed to roll back token for user ${job.data.userId}:`,
        rollbackError
        )
    }
})

process.on('SIGTERM', async () => {
    await worker.close()
    process.exit(0)
})