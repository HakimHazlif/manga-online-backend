import { ormConfiguration } from '../../config/db'
import { ComictypeController } from './comictype.controller'
import { ComictypeService } from './comictype.service'

const { service: comictypeService, controller: comictypeController } =
  ormConfiguration.createModule(
    'Comictype',
    ComictypeService,
    ComictypeController
  )

export { comictypeService, comictypeController }
