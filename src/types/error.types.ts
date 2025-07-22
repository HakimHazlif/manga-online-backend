export default interface HttpError extends Error {
  statusCode: number
  status: string
  isOperational?: boolean
  code?: string
  sqlMessage?: string
}
