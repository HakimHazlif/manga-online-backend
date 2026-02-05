import fs from 'fs'
import { CommentImageDto } from './dto/delete-comment-images.dto'
import {
  IBaseRepository,
  RepositoryConfig
} from '../../core/ports/BaseRepository'
import { ICommentImage } from './commentImage.interface'
import { BaseService } from '../../core/services/base.service'

export class CommentImageService extends BaseService<ICommentImage> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<
      ICommentImage,
      RepositoryConfig
    >
  ) {
    super(commentImageRepository, 'commentImage')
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
