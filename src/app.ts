import express, { Request, Response } from 'express'
import mangaRouter from './routers/mangaRouter'

const app = express()

app.use('/api/v4/manga', mangaRouter)

app.use((err: Error, req: Request, res: Response) => {
  console.error(err.stack)
  res.status(500).json({
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  })
})

export default app
