import express, { NextFunction, Request, Response } from 'express'
import mangaRouter from './routers/mangaRouter'
import chapterRouter from './routers/chapterRouter'

const app = express()
app.use(express.json())

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack)
  if (err)
    res.status(500).json({
      message: 'Internal Server Error',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    })

  next()
})

app.use('/api/v4/manga', mangaRouter)
app.use('/api/v4/chapters', chapterRouter)

export default app
