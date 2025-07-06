import express, { NextFunction, Request, Response } from 'express'
import mangaRouter from './routers/mangaRouter'
import chapterRouter from './routers/chapterRouter'
import globalErrorHandler from './controllers/errorController'
import AppError from './utils/appError'
import HttpError from './types/error'

const app = express()
app.use(express.json())

app.use('/api/v4/manga', mangaRouter)
app.use('/api/v4/chapters', chapterRouter)

app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
})
// app.all('*',(req: Request, res: Response, next: NextFunction) => {
//  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
// })

app.use(globalErrorHandler)

export default app
