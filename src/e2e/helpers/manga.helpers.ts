import { randomUUID } from 'crypto'
import { IManga } from '../../features/manga/manga.interface'
import { mangaRepository } from '../../features/manga/manga.module'
import { seedId } from '../../seed/e2e/seed.constants'
import { onCleanup, uniq } from './db.helpers'

// Mount path of the manga router (see app.ts: `app.use('/api/v4/manga', ...)`).
export const MANGA_BASE = '/api/v4/manga'

/** The permissions the manga routes ask for (seeded: see PERMISSION_ACTIONS). */
export const MANGA_PERMISSIONS = ['add_manga', 'edit_manga', 'delete_manga']

/** A valid UUID that no row has. */
export const unknownId = () => randomUUID()

/**
 * A valid POST /mangas body that uses the seeded status and comic type.
 * A property set to `undefined` is left out of the JSON.
 */
export function validMangaBody(overrides: Record<string, unknown> = {}) {
  const suffix = uniq()

  return {
    name: `Created Manga ${suffix}`,
    slug: `created-manga-${suffix}`,
    statusId: seedId('status', 1),
    typeId: seedId('comictype', 1),
    ...overrides
  }
}

/**
 * Creates a manga owned by `userId` through the repository (setup only) and
 * removes it after the test. Run `afterEach(runCleanups)` in the test file.
 */
export async function createOwnedManga(
  userId: string,
  overrides: Partial<IManga> = {}
): Promise<IManga> {
  const suffix = uniq()

  const manga = await mangaRepository.createOne({
    data: {
      name: `Created Manga ${suffix}`,
      slug: `created-manga-${suffix}`,
      statusId: seedId('status', 1),
      typeId: seedId('comictype', 1),
      userId,
      ...overrides
    }
  })

  onCleanup(() => mangaRepository.delete({ id: manga.id }))

  return manga
}

/**
 * Asserts a 404 that comes from the RESOURCE ("not found" thrown by the
 * service), not from the router. An unknown route also answers 404
 * ("Can't find ... on this server!"), so without this check a wrong
 * MANGA_BASE would make every "unknown id" test pass for the wrong reason.
 */
export function expectResourceNotFound(res: {
  status: number
  body: { message?: string }
}) {
  expect(res.status).toBe(404)
  expect(res.body.message).toBeDefined()
  expect(res.body.message).not.toMatch(/on this server/)
}
