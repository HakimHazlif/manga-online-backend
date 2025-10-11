import sharp from 'sharp'
import RequestHttp from '../types/request'
import multer, { FileFilterCallback } from 'multer'
import AppError from './appError.class'
import path from 'path'
import catchAsync from './catchAsync'

const multerStorage = multer.memoryStorage()

export class Avatar {
  private readonly ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp'
  ]
  private readonly allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp']

  private fileFilter = (
    req: RequestHttp,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ) => {
    if (!this.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new AppError('صورة غير صالحة. رجاء ارفع الصورة المناسبة', 400))
    }

    const ext = path.extname(file.originalname).toLowerCase()

    if (!this.allowedExtensions.includes(ext)) {
      return cb(new AppError('امتداد الصورة غير صالح', 400))
    }

    cb(null, true)
  }

  private avatarUpload = multer({
    storage: multerStorage,
    fileFilter: this.fileFilter,
    limits: {
      fileSize: 10 * 1024 * 1024
    }
  })

  public uploadUserAvatar = this.avatarUpload.single('avatar')

  public resizeUserAvatar = catchAsync(async (req, res, next) => {
    if (!req.file) return next()

    req.file.filename = `avatar-${req.user?.id}-${Math.random()}.webp`

    await sharp(req.file.buffer)
      .resize(400, 400)
      .toFormat('webp')
      .webp({ quality: 70 })
      .toFile(`public/img/users/${req.file.filename}`)

    req.body.avatar = `/img/users/${req.file.filename}`

    next()
  })
}
