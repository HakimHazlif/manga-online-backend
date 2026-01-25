import { Reaction } from '../entities/reaction.entity'
import { BaseService } from '../core/base.service'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class ReactionService extends BaseService<Reaction> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Reaction), 'reaction')
  }
}
