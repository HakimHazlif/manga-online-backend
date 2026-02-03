import { ormConfiguration } from '../config/db'
import { ComictypeController } from '../controllers/comictype.controller'
import { ComictypeService } from '../services/comictype.service'

const { service: comictypeService, controller: comictypeController } =
  ormConfiguration.createModule(
    'Comictype',
    ComictypeService,
    ComictypeController
  )

export { comictypeService, comictypeController }
