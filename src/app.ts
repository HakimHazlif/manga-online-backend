import express, { NextFunction, Request, Response } from 'express'
import 'reflect-metadata'
import mangaRouter from './features/manga/manga.route'
import chapterRouter from './features/chapter/chapter.route'
import pageRouter from './features/chapter/page/page.route'
import authorRouter from './features/author/author.route'
import userRouter from './features/user/user.route'
import categoryRouter from './features/category/category.route'
import permissionRouter from './features/permission/permission.route'
import authRouter from './features/user/auth/auth.route'
import oauthRouter from './features/user/oauth/oauth.route'
import comictypeRouter from './features/comictype/comictype.route'
import postRouter from './features/post/post.route'
import bookmarkRouter from './features/bookmark/bookmark.route'
import favoriteRouter from './features/favorite/favorite.route'
import ratingRouter from './features/rating/rating.route'
import dashboardRouter from './features/dashboard/dashboard.route'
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
import { callFailedEvent } from './queue/failedEvent'
import { mailWorker } from './queue/mail.worker'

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

// Covers uploaded before WebP covers live on the legacy host. `express.static`
// above already served every cover that exists here.
app.get('/img/manga/:slug/cover.webp', (req, res) => {
  const legacyBase = process.env.LEGACY_ASSETS_URL ?? 'https://www.onma.me'
  const slug = encodeURIComponent(req.params.slug)

  res.redirect(
    302,
    `${legacyBase}/uploads/manga/${slug}/cover/cover_250x350.jpg`
  )
})

io.on('connection', (socket: Socket) => {
  console.log('User connected:', socket.id)

  const routes = ['manga', 'chapter', 'post']

  routes.forEach((route) => {
    socket.on(`join_${route}_comments_room`, (referneceId: string) => {
      socket.join(`comments_${referneceId}`)
      console.log(`User ${socket.id} joined comment ${referneceId}`)
    })

    socket.on(`leave_${route}_comments_room`, (referenceId: string) => {
      socket.leave(`comments_${referenceId}`)
      console.log(`User ${socket.id} left comment ${referenceId}`)
    })
  })

  socket.on(`join_comment_replies_room`, (parentId: string) => {
    socket.join(`comments_${parentId}`)
    console.log(`User ${socket.id} joined comment ${parentId}`)
  })

  socket.on(`leave_comment_replies_room`, (parentId: string) => {
    socket.leave(`comments_${parentId}`)
    console.log(`User ${socket.id} left comment ${parentId}`)
  })

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id)
  })
})

// message queue
mailWorker.on('completed', (job) => {
  console.log(`Mail job ${job.id} completed (${job.data.template})`)
})

mailWorker.on('failed', callFailedEvent)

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
app.use('/api/v4/comictypes', comictypeRouter)
app.use('/api/v4/dashboard', dashboardRouter)

app.use((req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404))
})

app.use(globalErrorHandler)

export { app, server, io }
