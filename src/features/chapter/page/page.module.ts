import { composer } from '../../../config/ormModule'
import { PageController } from './page.controller'
import { PageService } from './page.service'

const { service: pageService, controller: pageController } =
  composer.createModule('Page', PageService, PageController)

export { pageService, pageController }
