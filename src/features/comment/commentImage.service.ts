import fs from 'fs'
import { CommentImageDto } from './dto/delete-comment-images.dto'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ICommentImage } from './commentImage.interface'
import { BaseService } from '../../core/services/base.service'

export class CommentImageService extends BaseService<ICommentImage> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<ICommentImage>
  ) {
    super(commentImageRepository, 'commentImage')
  }

  async insertImages(newImages: { imageUrl: string; commentId: string }[]) {
    return this.repository.create({ data: newImages })
  }

  async deleteImages(images: CommentImageDto[]) {
    const deletedImages = await this.repository.delete(images)

    if (deletedImages.affected === images.length)
      images.forEach(async (img) => {
        // delete image file from server
        const imagePath = `public${img.imageUrl}`
        fs.unlink(imagePath, (err) => {
          if (err) console.error('Error deleting image file:', err)
        })
      })
  }
}
