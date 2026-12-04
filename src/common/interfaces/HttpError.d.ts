import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client'

export default interface HttpError extends Error {
  message: string
  statusCode: number
  status: string
  isOperational?: boolean
  code?: string
  sqlMessage?: string
  meta?: Record<string, unknown>
}
