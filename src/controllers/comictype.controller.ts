import { Comictype } from '../entities/comictype.entity'
import { ComictypeService } from '../services/comictype.service'
import { BaseController } from './handleFactory'

export class ComictypeController extends BaseController<
  Comictype,
  ComictypeService
> {
  constructor() {
    super(new ComictypeService(), 'manga')
  }
}
