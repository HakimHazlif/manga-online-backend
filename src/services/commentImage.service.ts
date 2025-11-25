import { Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { CommentImage } from '../entities/commentImage.entity'

export class CommentImageService extends BaseService<CommentImage> {
  constructor(commentImageRepository: Repository<CommentImage>) {
    super(commentImageRepository, 'commentImage')
  }
}
