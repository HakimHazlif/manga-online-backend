import fs from 'fs'
import { CommentImageDto } from './dto/delete-comment-images.dto'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { ICommentImage } from './commentImage.interface'
import { BaseService } from '../../core/services/base.service'

export class CommentImageService<FComment> extends BaseService<
  ICommentImage<FComment>
> {
  constructor(
    protected readonly commentImageRepository: IBaseRepository<
      ICommentImage<FComment>
    >,
    table: 'mangaCommentImage' | 'chapterCommentImage' | 'postCommentImage'
  ) {
    super(commentImageRepository, table)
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
