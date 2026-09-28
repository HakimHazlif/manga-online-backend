import { MailJobData, mailQueue } from '../../queue/mail.queue'

export async function waitForMailJob(
  predicate: (data: MailJobData) => boolean,
  timeoutMs = 5000,
  pollIntervalMs = 100
): Promise<MailJobData> {
  const deadline = Date.now() + timeoutMs

  while (Date.now() < deadline) {
    const jobs = await mailQueue.getJobs([
      'completed'
      // 'waiting',
      // 'active',
      // 'delayed',
      // 'failed'
    ])

    const match = jobs.find((job) => predicate(job.data))
    if (match) return match.data

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs))
  }

  throw new Error('Timed out waiting for a matching mail job')
}

export async function clearMailQueue(): Promise<void> {
  await mailQueue.obliterate({ force: true })
}
