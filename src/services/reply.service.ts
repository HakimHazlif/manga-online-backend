import { Repository } from 'typeorm'
import { BaseService } from '../core/base.service'
import { Reply } from '../entities/reply.entity'

export class ReplyService extends BaseService<Reply> {
  constructor(replyRepository: Repository<Reply>) {
    super(replyRepository, 'reply')
  }
}
