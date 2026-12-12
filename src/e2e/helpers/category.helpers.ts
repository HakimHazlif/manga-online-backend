import { composer } from '../../config/ormModule'
import { ICategory } from '../../features/category/category.interface'
import { ICategoryManga } from '../../features/category/categoryManga.interface'
import { onCleanup, uniq } from './db.helpers'

// ASSUMPTION: confirm the mount path of the category router in your app
export const CATEGORY_BASE = '/api/v4/categories'

export const categoryRepository = composer.getRepository<ICategory>('Category')

export const categoryMangaRepository =
  composer.getRepository<ICategoryManga>('CategoryManga')

/**
 * A valid, unique category body (name and slug are unique columns).
 * It never starts with `Seed `, so it cannot collide with the seeded categories.
 */
export function validCategoryBody() {
  const suffix = uniq()

  return { name: `Action ${suffix}`, slug: `action-${suffix}` }
}

/**
 * Creates ONE extra category directly through the repository (setup only) and
 * removes it after the test. Run `afterEach(runCleanups)` in the test file.
 */
export async function seedCategory(
  data: Partial<ICategory> = validCategoryBody()
) {
  const category = await categoryRepository.createOne({ data })

  onCleanup(() => categoryRepository.delete({ id: category.id }))

  return category
}
