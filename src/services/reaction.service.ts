import { EntityTarget } from 'typeorm'
import { Reaction } from '../entities/reaction.entity'
import { BaseService } from '../core/base.service'

export class ReactionService extends BaseService<Reaction> {
  constructor(entity: EntityTarget<Reaction>) {
    super(entity, 'reaction')
  }
}
