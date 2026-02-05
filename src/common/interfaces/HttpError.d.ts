export default interface HttpError extends Error {
  message: string
  statusCode: number
  status: string
  isOperational?: boolean
  code?: string
  sqlMessage?: string
}
