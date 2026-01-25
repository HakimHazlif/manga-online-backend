import { EntityTarget, Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { CommentImage, CommentTypes } from '../entities/commentImage.entity'
import { UpdateCommentImageDto } from '../dtos/comment/update-comment.dto'
import fs from 'fs'
import { CommentImageDto } from '../dtos/comment/delete-comment-images.dto'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class CommentImageService extends BaseService<CommentImage> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(CommentImage), 'commentImage')
  }

  async insertImages(newImages: { imageUrl: string; commentId: number }[]) {
    const insertedNewImages = this.repository.create(newImages)

    return this.repository.save(insertedNewImages)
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
