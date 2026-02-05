import sharp from 'sharp'
import HttpRequest from '../common/interfaces/HttpRequest'
import multer, { FileFilterCallback } from 'multer'
import AppError from './appError.class'
import path from 'path'
import catchAsync from './catchAsync'

const multerStorage = multer.memoryStorage()

interface Image {
  fileFilter: (
    req: HttpRequest,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ) => void
  imageUpload: multer.Multer
}

export class ImageUploader implements Image {
  protected readonly ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp'
  ]
  protected readonly allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp']

  public fileFilter = (
    req: HttpRequest,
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

  public imageUpload = multer({
    storage: multerStorage,
    fileFilter: this.fileFilter,
    limits: {
      fileSize: 10 * 1024 * 1024
    }
  })
}

export class Avatar extends ImageUploader {
  public uploadUserAvatar = this.imageUpload.single('avatar')

  public resizeUserAvatar = catchAsync(async (req, res, next) => {
    if (!req.file) return next()

    req.file.filename = `avatar-${req.user?.id}-${Math.random() * 10}.webp`

    await sharp(req.file.buffer)
      .resize(400, 400)
      .toFormat('webp')
      .webp({ quality: 70 })
      .toFile(`public/img/users/${req.file.filename}`)

    req.body.avatar = `/img/users/${req.file.filename}`

    next()
  })
}

export class CommentImageUploader extends ImageUploader {
  public uploadCommentImages = this.imageUpload.array('images', 10)

  public resizeCommentImages = catchAsync(async (req, res, next) => {
    if (!req.files) return next()

    req.body.newImages = []

    await Promise.all(
      (req.files as Express.Multer.File[]).map(async (file, index) => {
        const filename = `comment-${req.params.id}-${Math.random() * 10}-${index}.webp`

        await sharp(file.buffer)
          .resize(800, 800, {
            fit: 'inside'
          })
          .toFormat('webp')
          .webp({ quality: 70 })
          .toFile(`public/img/comments/${filename}`)

        file.filename = filename
        req.body.newImages.push(`/img/comments/${filename}`)
      })
    )

    next()
  })
}
