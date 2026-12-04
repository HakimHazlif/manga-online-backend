import { LiteralObject } from '../../core/ports/args'
import { PrismaManager } from './prisma.manager'
import { PrismaRepositoryAdapter } from './prisma.repository.adapter'
import { PrismaSelectorsMap } from './prisma.selectors'

export interface PrismaClientProvider {
  getClient(): unknown
}

export class PrismaTransactionProvider<
  TEntity extends LiteralObject
> extends PrismaRepositoryAdapter<TEntity> {
  constructor(
    model: string,
    prismaManager?: PrismaManager,
    selectors?: PrismaSelectorsMap,
    clientProvider?: PrismaClientProvider
  ) {
    super(model, prismaManager, selectors)

    const provider = clientProvider ?? PrismaManager.getInstance()
    this.delegate = this.resolveDelegate(provider, model)
  }
}
