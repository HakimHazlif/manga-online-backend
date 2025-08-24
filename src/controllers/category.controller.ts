import { categoryService } from '../config/instances'
import { BaseController } from '../controllers/handleFactory'
import { Category } from '../entities/category.entity'
import { CategoryService } from '../services/category.service'

export class CategoryController extends BaseController<
  Category,
  CategoryService
> {
  constructor() {
    super(categoryService, 'manga')
  }
}
