import { Job, JobProgress } from 'bullmq'
import { MailJobData } from './mail.queue'
import { userRepository } from '../features/user/user.module'

export async function callFailedEvent(
  job: Job<MailJobData, any, string, JobProgress> | undefined,
  err: Error
): Promise<void> {
  if (!job) return

  const maxAttempts = job.opts.attempts ?? 1
  const isFinalAttempt = job.attemptsMade >= maxAttempts

  console.error(
    `Mail job ${job.id} failed (attempt ${job.attemptsMade}/${maxAttempts}, ${job.data.template}):`,
    err
  )

  if (!isFinalAttempt) return

  try {
    await userRepository.update({
      where: { id: job.data.userId },
      data: job.data.resetOnFailure
    })
    console.log(
      `Rolled back token for user ${job.data.userId} after permanent mail failure`
    )
  } catch (rollbackError) {
    console.error(
      `Failed to roll back token for user ${job.data.userId}:`,
      rollbackError
    )
  }
}
