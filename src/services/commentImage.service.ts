import { Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { CommentImage, CommentTypes } from '../entities/commentImage.entity'
import { UpdateCommentImageDto } from '../dtos/comment/update-comment.dto'
import fs from 'fs'
import { DeleteCommentImagesDto } from '../dtos/comment/delete-comment-images.dto'

export class CommentImageService extends BaseService<CommentImage> {
  constructor(commentImageRepository: Repository<CommentImage>) {
    super(commentImageRepository, 'commentImage')
  }

  async insertImages(newImages: { imageUrl: string; commentId: number }[]) {
    const insertedNewImages = this.repository.create(newImages)

    return this.repository.save(insertedNewImages)
  }

  async deleteImages(images: DeleteCommentImagesDto[]) {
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

  // async udpateImages(
  //   images: UpdateCommentImageDto[] | undefined,
  //   newImages: string[] | undefined,
  //   commentId: number
  // ): Promise<CommentImage[]> {
  //   const prevImages = await this.repository.find({
  //     where: {
  //       commentId
  //     }
  //   })

  //   if (!images) return prevImages

  //   console.log('images array', images)
  //   console.log('pervIamge:', prevImages)

  //   // create new ones if there is no already image
  //   if (!prevImages && newImages) {
  //     const insertedNewImages = this.repository.create(
  //       newImages.map((image) => ({
  //         imageUrl: image,
  //         commentId
  //       }))
  //     )

  //     return this.repository.save(insertedNewImages)
  //   }

  //   // I considered that images without id are new images to insert, and the others already exist in prevImages but don't in images argument are to delete.
  //   // Of course, the ones with id in images will stay as they are even if the user tried to change their URLs, because I suppose they are unchangeable. the reason behind this is the URLs are stored in server as an image (as a reference (URL directory)), so changing URL means changing the reference itself, and image won't be uploaded anymore. The user doesn't have the right to change the URLs of existing images, he can only delete them and add new ones.

  //   // Deleting images that are not in the images array (images paramter comes from client side in which the user may delete some)
  //   const imageIds = images.map((image) => image.id)
  //   const imageIdsForDelete = prevImages.filter(
  //     (image) => !imageIds.includes(image.id)
  //   )
  //   // .map((image) => image.id)

  //   console.log('imageIdsForDelete', imageIdsForDelete)

  //   if (imageIdsForDelete.length) {
  //     imageIdsForDelete.forEach(async (img) => {
  //       // delete image file from server
  //       const imagePath = `public${img.imageUrl}`
  //       fs.unlink(imagePath, (err) => {
  //         if (err) console.error('Error deleting image file:', err)
  //       })
  //     })

  //     await this.repository.delete(imageIdsForDelete)
  //   }

  //   // Inserting new images that don't have id (the user added them, so they didn't have id)
  //   // IMPORTANT: if the user sends an id for a new image by mistake, it will be ignored here
  //   if (newImages && newImages.length) {
  //     const imagesForInsert = newImages.map((image) => ({
  //       imageUrl: image,
  //       commentId
  //     }))

  //     const insertedNewImages = this.repository.create(imagesForInsert)
  //     await this.repository.save(insertedNewImages)
  //   }

  //   // Finally, return the updated list of images
  //   return await this.repository.find({
  //     where: {
  //       commentId
  //     }
  //   })
  // }
}
