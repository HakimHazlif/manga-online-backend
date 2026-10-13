import { randomUUID } from 'crypto'
import { composer } from '../../config/ormModule'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { AuthorMangaType } from '../../../prisma/generated/prisma/enums'
import { signupAndVerify, signupVerifyAndLogin } from './auth.helpers'
import { IAuthor } from '../../features/author/author.interface'
import { userRepository } from '../../features/user/user.module'
import { IStatus } from '../../features/manga/status.interface'
import { comictypeRepository } from '../../features/comictype/comictype.module'
import { mangaRepository } from '../../features/manga/manga.module'
import {
  roleRepository,
  roleService
} from '../../features/permission/role/role.module'

export const AUTHOR_BASE = '/api/v4/authors'

const statusRepository = composer.getRepository<IStatus>('Status')

/**
 * A repository whose entity shape we do not care about. Used for the tables
 * that are only seeded here (status, comictype, manga, roles, users).
 */

const uniq = () => randomUUID().slice(0, 8)

// ───────────────────────────── Seeding ─────────────────────────────

export async function createAuthor(
  name = `Author ${uniq()}`
): Promise<IAuthor> {
  return await composer
    .getRepository<IAuthor>('Author')
    .createOne({ data: { name } })
}

/**
 * Creates the minimum a manga needs (status, comic type, owner) and the manga.
 *
 * ADJUST HERE if your Prisma schema uses other required columns or field names
 * (for example `comictypeId` instead of `comicTypeId`).
 */
export async function createManga(title = `Manga ${uniq()}`) {
  const suffix = uniq()
  const owner = await signupAndVerify()
  const ownerRow = await userRepository.findOneBy({
    email: owner.email
  })

  const status = await statusRepository.createOne({
    data: { label: `status-${suffix}` }
  })
  const comictype = await comictypeRepository.createOne({
    data: { label: `type-${suffix}` }
  })

  const manga = await mangaRepository.createOne({
    data: {
      name: title,
      slug: `manga-${suffix}`,
      statusId: status.id,
      typeId: comictype.id,
      userId: ownerRow?.id
    }
  })

  return { id: manga.id as string, title: manga.name }
}

export async function linkAuthorToManga(
  authorId: string,
  mangaId: string,
  type: AuthorMangaType
) {
  return composer
    .getRepository('AuthorManga')
    .createOne({ data: { authorId, mangaId, type } })
}

// ───────────────────────── Authenticated sessions ─────────────────────────

/** A verified, logged-in user with the default role (no author permissions). */
export async function loginAsUser() {
  return signupVerifyAndLogin()
}

/**
 * A verified, logged-in user promoted to the seeded `Admin` role, which is
 * expected to hold `create_author` and `edit_author` (seeded in globalSetup).
 */
export async function loginAsAdmin() {
  const session = await signupVerifyAndLogin()

  const users = userRepository

  const [user, adminRole] = await Promise.all([
    userRepository.findOneBy({ email: session.user.email }),
    roleRepository.findOneBy({ name: 'Admin' })
  ])

  if (!user || !adminRole)
    throw new Error('Cannot promote the test user: user or Admin role missing')

  // Setup shortcut only: the behavior under test still goes through HTTP.
  await userRepository.update({
    where: { id: user.id as string },
    data: { roleId: adminRole.id }
  })

  return session
}
