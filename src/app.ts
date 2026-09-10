import express, { NextFunction, Request, Response } from 'express'
import 'reflect-metadata'
import mangaRouter from './features/manga/manga.route'
import chapterRouter from './features/chapter/chapter.route'
import pageRouter from './features/chapter/page/page.route'
import authorRouter from './features/author/author.route'
import userRouter from './features/user/user.route'
import categoryRouter from './features/category/category.route'
import permissionRouter from './features/permission/permission.route'
import commentRouter from './features/comment/comment.route'
import reactionRouter from './features/reaction/reaction.route'
import authRouter from './features/user/auth/auth.route'
import oauthRouter from './features/user/oauth/oauth.route'
import comictypeRouter from './features/comictype/comictype.route'
import postRouter from './features/post/post.route'
import bookmarkRouter from './features/bookmark/bookmark.route'
import favoriteRouter from './features/favorite/favorite.route'
import ratingRouter from './features/rating/rating.route'
import globalErrorHandler from './controllers/error.controller'
import AppError from './utils/error/AppError'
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
import { CommentableTypes } from './features/comment/enums/CommentableTypes'

const app = express()

app.set('trust proxy', 1)

const { window } = new JSDOM('')
const DOMPurify = createDOMPurify(window)

app.use(helmet())

app.use(
  cors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  })
)

const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling']
})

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

  const rooms = Object.values(CommentableTypes)

  for (let room of rooms) {
    socket.on(`join_${room}_room`, (itemId: string) => {
      socket.join(`${room}_${itemId}`)
      console.log(`User ${socket.id} joined ${room} ${itemId}`)
    })

    socket.on(`leave_${room}_room`, (itemId: string) => {
      socket.leave(`${room}_${itemId}`)
      console.log(`User ${socket.id} left ${room} ${itemId}`)
    })
  }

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
app.use('/api/v4/reactions', reactionRouter)
app.use('/api/v4/comictypes', comictypeRouter)

app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
})

app.use(globalErrorHandler)

export { app, server }
