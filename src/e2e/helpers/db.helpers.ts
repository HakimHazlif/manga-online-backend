import { randomUUID } from 'crypto'
import { IBaseRepository } from '../../core/ports/BaseRepository'

/**
 * Helpers for tests that share the seeded database.
 *
 * The database is seeded once and never reset between tests, so every row a
 * test creates must be removed by that test. The pattern is:
 *
 *   afterEach(runCleanups)                       // once per test file
 *   const author = await createAuthor()          // helpers register their own cleanup
 *   trackCreated(authorRepository(), res)        // rows created through the API
 *   onCleanup(() => repository.delete({ id }))   // anything else
 *
 * The registry lives in module state, which Jest isolates per test file.
 */

type CleanupTask = () => Promise<unknown>

const cleanups: CleanupTask[] = []

/** Registers a task to run after the current test (last registered runs first). */
export function onCleanup(task: CleanupTask): void {
  cleanups.push(task)
}

/**
 * Runs and empties the registry. Last in, first out, so children are removed
 * before their parents. A failing task is reported but does not stop the others.
 */
export async function runCleanups(): Promise<void> {
  while (cleanups.length > 0) {
    const task = cleanups.pop() as CleanupTask

    try {
      await task()
    } catch (error) {
      console.warn('[e2e cleanup] a cleanup task failed:', error)
    }
  }
}

/**
 * Registers the deletion of the row an API response just created (`data.id`).
 * Call it right after the request and BEFORE the assertions, so the row is
 * removed even when the test fails. Does nothing when the response has no id.
 */
export function trackCreated(
  repository: Pick<IBaseRepository<any>, 'delete'>,
  res: { body?: { data?: { id?: unknown } } }
): void {
  const id = res.body?.data?.id

  if (typeof id === 'string') onCleanup(() => repository.delete({ id }))
}

/**
 * Number of rows of a repository. Uses `findAndCount` because `getCount({})`
 * returns 0 in the Prisma adapter when no `where` is given.
 */
export async function countRows(
  repository: Pick<IBaseRepository<any>, 'findAndCount'>
): Promise<number> {
  const [, total] = await repository.findAndCount({})

  return total
}

/** A short unique suffix for names, slugs and e-mails created by a test. */
export const uniq = (): string => randomUUID().slice(0, 8)
