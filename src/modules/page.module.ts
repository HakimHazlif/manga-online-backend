import { ormConfiguration } from '../config/db'
import { PageController } from '../controllers/page.controller'
import { PageService } from '../services/page.service'

const { service: pageService, controller: pageController } =
  ormConfiguration.createModule('Page', PageService, PageController)

export { pageService, pageController }
