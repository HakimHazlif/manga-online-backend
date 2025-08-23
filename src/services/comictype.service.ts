import { Comictype } from '../entities/comictype.entity'
import { BaseService } from './base.service'

export class ComictypeService extends BaseService<Comictype> {
  constructor() {
    super(Comictype, 'comictype')
  }
}
