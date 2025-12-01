import express, { NextFunction, Request, Response } from 'express'
import 'reflect-metadata'
import mangaRouter from './routers/manga.route'
import chapterRouter from './routers/chapter.route'
import pageRouter from './routers/page.route'
import authorRouter from './routers/author.route'
import userRouter from './routers/user.route'
import categoryRouter from './routers/category.route'
import permissionRouter from './routers/permission.route'
import commentRouter from './routers/comment.route'
import replyRouter from './routers/reply.route'
import authRouter from './routers/auth.route'
import oauthRouter from './routers/oauth.route'
import comictypeRouter from './routers/comictype.route'
import postRouter from './routers/post.route'
import bookmarkRouter from './routers/bookmark.route'
import favoriteRouter from './routers/favorite.route'
import ratingRouter from './routers/rating.route'
import globalErrorHandler from './controllers/error.controller'
import AppError from './utils/appError.class'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import createDOMPurify from 'dompurify'
import { JSDOM } from 'jsdom'
import hpp from 'hpp'
import compression from 'compression'
import helmet from 'helmet'
import path from 'path'
import http from 'http'
import { Socket, Server } from 'socket.io'
import rateLimit from 'express-rate-limit'
import RequestHttp from './types/request'

const app = express()

app.set('trust proxy', 1)

const { window } = new JSDOM('')
const DOMPurify = createDOMPurify(window)

const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  }
})

app.use(
  cors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  })
)

app.use(helmet())

// const limiter = rateLimit({
//   max: 100,
//   windowMs: 60 * 60 * 1000,
//   // allow 100 requests from the same IP in one hour
//   message: 'Too many requests from this IP, please try again in an hour!'
// })

// app.use('/api', limiter) // use limiter only if /api

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use(cookieParser())

app.use((req: Request, res: Response, next: NextFunction) => {
  const sanitize = (obj: any) => {
    if (typeof obj !== 'object' || obj === null) return

    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'string') {
        obj[key] = DOMPurify.sanitize(value)
      } else if (typeof value === 'object') {
        sanitize(value)
      }
    })
  }

  if (req.body) sanitize(req.body)
  if (req.query) sanitize(req.query)
  if (req.params) sanitize(req.params)

  next()
})

app.use(hpp())

app.use(compression())

const publicPath = path.join(process.cwd(), 'public')
app.use(express.static(publicPath))

io.on('connection', (socket: Socket) => {
  console.log('User connected:', socket.id)

  socket.on('join_manga_room', (mangaId: number) => {
    socket.join(`manga_${mangaId}`)
    console.log(`User ${socket.id} joined manga ${mangaId}`)
  })

  socket.on('leave_manga_room', (mangaId: number) => {
    socket.leave(`manga_${mangaId}`)
    console.log(`User ${socket.id} left manga ${mangaId}`)
  })

  socket.on('join_chapter_room', (chapterId: number) => {
    socket.join(`chapters_${chapterId}`)
    console.log(`User ${socket.id} joined chapter ${chapterId}`)
  })

  socket.on('leave_chapter_room', (chapterId: number) => {
    socket.leave(`chapters_${chapterId}`)
    console.log(`User ${socket.id} left chapter ${chapterId}`)
  })

  socket.on('join_post_room', (postId: number) => {
    socket.join(`posts_${postId}`)
    console.log(`User ${socket.id} joined post ${postId}`)
  })

  socket.on('leave_post_room', (postId: number) => {
    socket.leave(`posts_${postId}`)
    console.log(`User ${socket.id} left post ${postId}`)
  })

  socket.on('join_comments_room', (commentId: number) => {
    socket.join(`comment_${commentId}`)
    console.log(`User ${socket.id} joined comment ${commentId}`)
  })

  socket.on('leave_comments_room', (commentId: number) => {
    socket.leave(`comment_${commentId}`)
    console.log(`User ${socket.id} left comment ${commentId}`)
  })

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id)
  })
})

app.set('io', io)

app.use('/api/v4/auth', authRouter)
app.use('/api/v4/oauth', oauthRouter)
app.use('/api/v4/manga', mangaRouter)
app.use('/api/v4/chapters', chapterRouter)
app.use('/api/v4/pages', pageRouter)
app.use('/api/v4/authors', authorRouter)
app.use('/api/v4/users', userRouter)
app.use('/api/v4/categories', categoryRouter)
app.use('/api/v4/permissions', permissionRouter)
app.use('/api/v4/posts', postRouter)
app.use('/api/v4/bookmarks', bookmarkRouter)
app.use('/api/v4/favorites', favoriteRouter)
app.use('/api/v4/ratings', ratingRouter)
app.use('/api/v4/comments', commentRouter)
app.use('/api/v4/replies', replyRouter)
app.use('/api/v4/comictypes', comictypeRouter)

app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
})

app.use(globalErrorHandler)

export default app
