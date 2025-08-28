import express, { NextFunction, Request, Response } from 'express'
import 'reflect-metadata'
import mangaRouter from './routers/manga.route'
import chapterRouter from './routers/chapter.route'
import pageRouter from './routers/page.route'
import authorRouter from './routers/author.route'
import userRouter from './routers/user.route'
import categoryRouter from './routers/category.route'
import permissionRouter from './routers/permission.route'
import reviewRouter from './routers/review.route'
import commentRouter from './routers/comment.route'
import authRouter from './routers/auth.route'
import comictypeRouter from './routers/comictype.route'
import postRouter from './routers/post.route'
import globalErrorHandler from './controllers/error.controller'
import AppError from './utils/appError.class'
import cors from 'cors'

const app = express()
app.use(express.json())

app.use(
  cors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  })
)

app.use('/api/v4/manga', mangaRouter)
app.use('/api/v4/chapters', chapterRouter)
app.use('/api/v4/pages', pageRouter)
app.use('/api/v4/authors', authorRouter)
app.use('/api/v4/auth', authRouter)
app.use('/api/v4/users', userRouter)
app.use('/api/v4/categories', categoryRouter)
app.use('/api/v4/permissions', permissionRouter)
app.use('/api/v4/posts', postRouter)
app.use('/api/v4/reviews', reviewRouter)
app.use('/api/v4/comments', commentRouter)
app.use('/api/v4/comictypes', comictypeRouter)

app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
})
// app.all('*',(req: Request, res: Response, next: NextFunction) => {
//  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
// })

app.use(globalErrorHandler)

export default app
