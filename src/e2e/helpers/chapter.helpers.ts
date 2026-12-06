import { randomUUID } from 'crypto'
import { composer } from '../../config/ormModule'
import { IChapter } from '../../features/chapter/chapter.interface'
import { IPage } from '../../features/chapter/page/page.interface'
import { IPermission } from '../../features/permission/permission.interface'
import { IPermissionRole } from '../../features/permission/permissionRole/permissionRole.interface'
import { userRepository } from '../../features/user/user.module'
import { mangaRepository } from '../../features/manga/manga.module'
import { comictypeRepository } from '../../features/comictype/comictype.module'
import { roleRepository } from '../../features/permission/role/role.module'
import {
  loginAsSeedAdmin,
  loginAsSeedRegularUser,
  signupAndVerify,
  signupVerifyAndLogin
} from './auth.helpers'
import { IStatus } from '../../features/status/status.interface'

// ASSUMPTION: confirm the mount paths of the chapter and page routers in your app
export const CHAPTER_BASE = '/api/v4/chapters'
export const PAGE_BASE = '/api/v4/pages'

/** The permissions that only work on the user's own rows (seeded by the seed script). */
export const CHAPTER_PERMISSIONS = [
  'add_chapter',
  'edit_chapter',
  'delete_chapter'
]

/** The permissions that work on rows of any user (seeded by the seed script). */
export const ANY_CHAPTER_PERMISSIONS = [
  'add_chapter_to_any_manga',
  'edit_any_chapter',
  'delete_any_chapter'
]

export const uniq = () => randomUUID().slice(0, 8)

const statusRepository = composer.getRepository<IStatus>('Status')
const permissionRepository = composer.getRepository<IPermission>('Permission')
const permissionRoleRepository =
  composer.getRepository<IPermissionRole>('PermissionRole')

export const chapterRepository = () =>
  composer.getRepository<IChapter>('Chapter')
export const pageRepository = () => composer.getRepository<IPage>('Page')

// ───────────────────────────── Users and sessions ─────────────────────────────

async function userIdOf(email: string): Promise<string> {
  const user = await userRepository.findOneBy({ email })
  if (!user) throw new Error(`Cannot find the test user ${email}`)

  return user.id as string
}

/** A verified user without a session (an owner of seeded rows). */
export async function createUserId(): Promise<string> {
  const user = await signupAndVerify()

  return userIdOf(user.email)
}

/** A logged-in user whose role does NOT have the chapter permissions. */
export async function loginAsPlainUser() {
  const session = await loginAsSeedRegularUser()

  return { ...session, userId: await userIdOf(session.user.email) }
}

/** A logged-in Admin (bypasses the ownership checks). */
export async function loginAsAdminWithId() {
  const session = await loginAsSeedAdmin()

  return { ...session, userId: await userIdOf(session.user.email) }
}

/**
 * A logged-in user on a NEW role that holds exactly `permissionNames`
 * (the three chapter permissions by default). It is not an Admin, so the
 * ownership checks apply to it. Setup shortcut: the behavior under test
 * still goes through HTTP.
 */
export async function loginAsEditor(permissionNames = CHAPTER_PERMISSIONS) {
  const session = await signupVerifyAndLogin()
  const userId = await userIdOf(session.user.email)
  const suffix = uniq()

  const role = await roleRepository.createOne({
    data: { name: `Editor ${suffix}`, slug: `editor-${suffix}` }
  })

  const links: Partial<IPermissionRole>[] = []

  for (const name of permissionNames) {
    const permission = await permissionRepository.findOneBy({ name })
    if (!permission) throw new Error(`Permission "${name}" is not seeded`)

    links.push({ roleId: role.id, permissionId: permission.id })
  }

  if (links.length) await permissionRoleRepository.createMany({ data: links })

  await userRepository.update({
    where: { id: userId },
    data: { roleId: role.id }
  })

  return { ...session, userId, roleId: role.id as string }
}

/** A logged-in non-Admin user whose role holds exactly these permissions. */
export const loginWithPermissions = (...permissionNames: string[]) =>
  loginAsEditor(permissionNames)

// ───────────────────────────── Seeding ─────────────────────────────

/** A manga owned by `userId` (it needs a status and a comic type). */
export async function createMangaFor(userId: string, name = `Manga ${uniq()}`) {
  const suffix = uniq()

  const status = await statusRepository.createOne({
    data: { label: `status-${suffix}` }
  })
  const comictype = await comictypeRepository.createOne({
    data: { label: `type-${suffix}` }
  })

  const manga = await mangaRepository.createOne({
    data: {
      name,
      slug: `manga-${suffix}`,
      statusId: status.id,
      typeId: comictype.id,
      userId
    }
  })

  return {
    id: manga.id as string,
    name: manga.name as string,
    slug: manga.slug as string
  }
}

export async function createChapter(
  data: Partial<IChapter> & { mangaId: string; userId: string }
): Promise<IChapter> {
  const suffix = uniq()

  return chapterRepository().createOne({
    data: {
      slug: `chapter-${suffix}`,
      number: 1,
      ...data
    }
  })
}

/** `count` chapters numbered 1..count (use it for pagination, e.g. 55). */
export async function createChapters(
  mangaId: string,
  userId: string,
  count: number
): Promise<IChapter[]> {
  return chapterRepository().createMany({
    data: Array.from({ length: count }, (_, i) => ({
      slug: `chapter-${i + 1}`,
      name: `Chapter ${i + 1}`,
      number: i + 1,
      mangaId,
      userId
    }))
  })
}

export async function createPage(
  chapterId: string,
  data: Partial<IPage> = {}
): Promise<IPage> {
  return pageRepository().createOne({
    data: {
      image: `pages/${uniq()}.webp`,
      slug: 1,
      external: false,
      chapterId,
      ...data
    }
  })
}

// ───────────────────────────── Request bodies ─────────────────────────────

/** A valid POST /chapters body. A property set to `undefined` is left out of the JSON. */
export function validChapterBody(
  mangaId: string,
  overrides: Record<string, unknown> = {}
) {
  return {
    slug: `chapter-${uniq()}`,
    name: `Chapter ${uniq()}`,
    number: 1,
    mangaId,
    ...overrides
  }
}

/** A valid POST /pages body (an internal image path). */
export function validPageBody(
  chapterId: string,
  overrides: Record<string, unknown> = {}
) {
  return {
    image: `pages/${uniq()}.webp`,
    slug: 1,
    external: false,
    chapterId,
    ...overrides
  }
}
