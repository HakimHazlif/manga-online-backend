import { ormConfiguration } from '../../../config/db'
import { PageController } from './page.controller'
import { PageService } from './page.service'

const { service: pageService, controller: pageController } =
  ormConfiguration.createModule('Page', PageService, PageController)

export { pageService, pageController }
