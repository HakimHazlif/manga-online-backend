import { composer } from '../../config/ormModule'
import { AuthorMangaType } from '../../../prisma/generated/prisma/enums'
import { IAuthor } from '../../features/author/author.interface'
import { IAuthorManaga } from '../../features/category/authorManga.interface'
import { mangaRepository } from '../../features/manga/manga.module'
import { SEED_USERS, seedId } from '../../seed/e2e/seed.constants'
import { onCleanup, uniq } from './db.helpers'

export const AUTHOR_BASE = '/api/v4/authors'

export const authorRepository = () => composer.getRepository<IAuthor>('Author')

export const authorMangaRepository = () =>
  composer.getRepository<IAuthorManaga>('AuthorManga')

// ───────────────────────────── Seeding ─────────────────────────────
// The seeded data (60 authors, 60 manga, ...) comes from `npm run e2e:seed`.
// The helpers below add ONE extra row for a test and register its removal;
// run `afterEach(runCleanups)` in the test file.

/** Creates an author (name does not start with `Seed `) and removes it after the test. */
export async function createAuthor(
  name = `Created Author ${uniq()}`
): Promise<IAuthor> {
  const author = await authorRepository().createOne({ data: { name } })

  onCleanup(() => authorRepository().delete({ id: author.id }))

  return author
}

/**
 * Creates a manga owned by the seeded admin, with the first seeded status and
 * comic type, and removes it after the test (its links go with it: cascade).
 */
export async function createManga(title = `Created Manga ${uniq()}`) {
  const manga = await mangaRepository.createOne({
    data: {
      name: title,
      slug: `created-manga-${uniq()}`,
      statusId: seedId('status', 1),
      typeId: seedId('comictype', 1),
      userId: SEED_USERS.admin.id
    }
  })

  onCleanup(() => mangaRepository.delete({ id: manga.id as string }))

  return { id: manga.id as string, title: manga.name }
}

/**
 * Links an author to a manga. No cleanup of its own: the link is deleted with
 * the author or the manga it belongs to (onDelete: Cascade).
 */
export async function linkAuthorToManga(
  authorId: string,
  mangaId: string,
  type: AuthorMangaType
) {
  return composer
    .getRepository('AuthorManga')
    .createOne({ data: { authorId, mangaId, type } })
}
