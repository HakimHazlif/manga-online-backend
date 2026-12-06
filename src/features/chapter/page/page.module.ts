import { composer } from '../../../config/ormModule'
import { chapterService } from '../chapter.module'
import { PageController } from './page.controller'
import { PageService } from './page.service'

const { service: pageService, controller: pageController } =
  composer.createModule('Page', PageService, PageController, {
    injectIntoController: [chapterService]
  })

export { pageService, pageController }
