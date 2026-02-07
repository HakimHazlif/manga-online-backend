import sharp from 'sharp'
import catchAsync from '../catchAsync'
import { ImageUploader } from './ImageUploader'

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
