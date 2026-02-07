import HttpRequest from '../../common/interfaces/HttpRequest'
import multer, { FileFilterCallback } from 'multer'
import AppError from '../error/AppError'
import path from 'path'
import { Image } from './Image'

const multerStorage = multer.memoryStorage()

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
