import { PrismaManager } from './adapters/prisma/prisma.manager'
import { io, server } from './app'
import { Config } from './config/config'
import { RedisManager } from './config/redisManager'
import { mailWorker } from './queue/mail.worker'

const config = Config.getInstance()
const port = config.port || 3000
const clientUrl = config.clientUrl || `http://localhost:${port}`

const httpServer = server.listen(port, () => {
  console.log(`Server is running on ${clientUrl}`)
})

let shuttingDown = false

async function gracefulShutdown(
  reason: string,
  exitCode: number = 0
): Promise<void> {
  // Guards against a second signal (or an error firing during shutdown itself) re-entering this and racing against the first attempt.
  if (shuttingDown) return
  shuttingDown = true

  console.log(`\n${reason} received. Shutting down gracefully...`)

  // Force-exit if something hangs (an open socket, a stuck connection) rather than leaving the process alive indefinitely. .unref() so this timer itself doesn't keep the process alive if shutdown finishes cleanly well before it fires.
  const forceExitTimer = setTimeout(() => {
    console.error('Graseful shutdown timed out – forcing exit')
    process.exit(1)
  }, 10000)

  forceExitTimer.unref()

  try {
    // Stop accepting new Socket.IO connections and close existing ones
    // first — io is attached to the same underlying HTTP server, so closing it before the HTTP server avoids it trying to write to sockets that are already being torn down.
    await new Promise<void>((resolve) => io.close(() => resolve()))

    // Stop accepting new HTTP connections; resolves once in-flight requests finish and existing connections close.
    await new Promise<void>((resolve, reject) => {
      httpServer.close((err) => (err ? reject(err) : resolve()))
    })

    // the worker should
    // stop pulling new jobs and finish whatever it's mid-processing BEFORE
    // the DB connection it might need (for the rollback-on-failure path)
    // goes away.
    await mailWorker.close()

    await PrismaManager.getInstance().disconnect()
    await RedisManager.getInstance().close()

    console.log('Cleanup complete. Exiting')
    process.exit(exitCode)
  } catch (error) {
    console.log('Error during graceful shutdown:', error)
    process.exit(1)
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.on('SIGINT', () => gracefulShutdown('SIGINT')) // Ctrl+C in dev

// Safety nets: an uncaught error anywhere shouldn't leave the process
// in an undefined state indefinitely — attempt the same clean shutdown
// rather than crashing without releasing DB/Redis connections.
process.on('uncaughtException', (error) => {
  console.log('Uncaught exception:', error)
  void gracefulShutdown('uncaughtException', 1)
})

process.on('unhandledRejection', (reason) => {
  console.log('Unhandled promise rejection:', reason)
  void gracefulShutdown('unhandledRejection', 1)
})
