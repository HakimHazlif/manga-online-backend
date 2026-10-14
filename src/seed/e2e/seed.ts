import '../../e2e/setup/loadEnv' // MUST stay first: loads .env.e2e before Prisma reads DATABASE_URL
import * as bcrypt from 'bcrypt'
import { PrismaManager } from '../../adapters/prisma/prisma.manager'
import {
  assertConnectedToE2eDatabase,
  assertE2eEnvironment
} from '../../e2e/setup/assertE2eDatabase'
import {
  PERMISSION_ACTIONS,
  PERMISSION_RESOURCES,
  SEED_COMICTYPES,
  SEED_COUNTS,
  SEED_PASSWORD,
  SEED_ROLES,
  SEED_STATUSES,
  SEED_USERS,
  TOTAL_CHAPTERS,
  authorName,
  categoryName,
  categorySlug,
  chapterIndex,
  mangaName,
  mangaSlug,
  pad,
  postTitle,
  seedDate,
  seedId,
  seedUser
} from './seed.constants'

/**
 * Seeds the e2e database ONCE, before the test run:
 *
 *   npm run e2e:seed        (or npm run e2e:prepare, which also migrates and resets)
 *
 * - Every id is deterministic (see seed.constants.ts).
 * - `skipDuplicates` makes a second run harmless, but the clean way to start
 *   over is `npm run e2e:reset` followed by `npm run e2e:seed`.
 * - It refuses to run against a database whose name does not contain "e2e".
 */

const range = (size: number) => Array.from({ length: size }, (_, i) => i + 1)

async function main() {
  assertE2eEnvironment()

  const manager = PrismaManager.getInstance()
  const client = manager.getClient()

  await assertConnectedToE2eDatabase(client)

  console.log('🌱 Seeding the e2e database...')

  const log = (label: string, count: number) =>
    console.log(`  ✓ ${label}: ${count}`)

  // ---------------------------------------------------------------- roles
  const roles = Object.values(SEED_ROLES).map(({ id, name, slug }) => ({
    id,
    name,
    slug
  }))
  log(
    'roles',
    (await client.role.createMany({ data: roles, skipDuplicates: true })).count
  )

  // ---------------------------------------------------------------- permissions
  const permissionNames = PERMISSION_RESOURCES.flatMap((resource) =>
    PERMISSION_ACTIONS.map((action) => `${action}_${resource}`)
  )

  const permissions = permissionNames.map((name, i) => ({
    id: seedId('permission', i + 1),
    name,
    displayName: name.replace('_', ' ')
  }))
  log(
    'permissions',
    (
      await client.permission.createMany({
        data: permissions,
        skipDuplicates: true
      })
    ).count
  )

  // Admin receives every permission; User and Guest receive none.
  const permissionRoles = permissions.map((permission, i) => ({
    id: seedId('permissionRole', i + 1),
    permissionId: permission.id,
    roleId: SEED_ROLES.admin.id
  }))
  log(
    'permission_role',
    (
      await client.permissionRole.createMany({
        data: permissionRoles,
        skipDuplicates: true
      })
    ).count
  )

  // ---------------------------------------------------------------- users
  // One hash for everybody: hashing 55 passwords would only slow the seed down.
  const password = await bcrypt.hash(SEED_PASSWORD, 10)

  const namedUsers = [
    { ...SEED_USERS.admin, roleId: SEED_ROLES.admin.id, isVerified: true },
    { ...SEED_USERS.user, roleId: SEED_ROLES.user.id, isVerified: true },
    { ...SEED_USERS.unverified, roleId: SEED_ROLES.user.id, isVerified: false }
  ]

  const generatedUsers = range(SEED_COUNTS.users)
    .filter((n) => n > namedUsers.length)
    .map((n) => ({
      ...seedUser(n),
      roleId: SEED_ROLES.user.id,
      isVerified: true
    }))

  const users = [...namedUsers, ...generatedUsers].map((user, i) => ({
    ...user,
    password,
    createdAt: seedDate(i + 1)
  }))
  log(
    'users',
    (await client.user.createMany({ data: users, skipDuplicates: true })).count
  )

  // ---------------------------------------------------------------- reference data
  const statuses = SEED_STATUSES.map((label, i) => ({
    id: seedId('status', i + 1),
    label,
    createdAt: seedDate(i + 1)
  }))
  log(
    'status',
    (await client.status.createMany({ data: statuses, skipDuplicates: true }))
      .count
  )

  const comictypes = SEED_COMICTYPES.map((label, i) => ({
    id: seedId('comictype', i + 1),
    label,
    createdAt: seedDate(i + 1)
  }))
  log(
    'comictype',
    (
      await client.comictype.createMany({
        data: comictypes,
        skipDuplicates: true
      })
    ).count
  )

  const categories = range(SEED_COUNTS.categories).map((n) => ({
    id: seedId('category', n),
    name: categoryName(n),
    slug: categorySlug(n),
    createdAt: seedDate(n)
  }))
  log(
    'category',
    (
      await client.category.createMany({
        data: categories,
        skipDuplicates: true
      })
    ).count
  )

  const authors = range(SEED_COUNTS.authors).map((n) => ({
    id: seedId('author', n),
    name: authorName(n),
    createdAt: seedDate(n)
  }))
  log(
    'author',
    (await client.author.createMany({ data: authors, skipDuplicates: true }))
      .count
  )

  // ---------------------------------------------------------------- manga
  const mangas = range(SEED_COUNTS.mangas).map((n) => ({
    id: seedId('manga', n),
    name: mangaName(n),
    slug: mangaSlug(n),
    statusId: seedId('status', ((n - 1) % statuses.length) + 1),
    typeId: seedId('comictype', ((n - 1) % comictypes.length) + 1),
    userId: SEED_USERS.admin.id,
    summary: `Summary of ${mangaName(n)}`,
    hot: n % 10 === 0,
    views: 0,
    createdAt: seedDate(n)
  }))
  log(
    'manga',
    (await client.manga.createMany({ data: mangas, skipDuplicates: true }))
      .count
  )

  // Author #1 is the Author of EVERY manga (pagination); each manga also has
  // its own Author (author n) and an Artist (the next author).
  const authorMangaLinks = new Map<
    string,
    { mangaId: string; authorId: string; type: 'Author' | 'Artist' }
  >()

  const addAuthorLink = (
    mangaN: number,
    authorN: number,
    type: 'Author' | 'Artist'
  ) => {
    const link = {
      mangaId: seedId('manga', mangaN),
      authorId: seedId('author', authorN),
      type
    }
    authorMangaLinks.set(`${link.mangaId}|${link.authorId}|${type}`, link)
  }

  for (const n of range(SEED_COUNTS.mangas)) {
    addAuthorLink(n, n, 'Author')
    addAuthorLink(n, 1, 'Author')
    addAuthorLink(n, (n % SEED_COUNTS.authors) + 1, 'Artist')
  }
  log(
    'author_manga',
    (
      await client.authorManga.createMany({
        data: [...authorMangaLinks.values()],
        skipDuplicates: true
      })
    ).count
  )

  // Category #1 holds EVERY manga (pagination); each manga also has one own category.
  const categoryMangaLinks = new Map<
    string,
    { mangaId: string; categoryId: string }
  >()

  for (const n of range(SEED_COUNTS.mangas)) {
    for (const categoryN of [1, (n % SEED_COUNTS.categories) + 1]) {
      const link = {
        mangaId: seedId('manga', n),
        categoryId: seedId('category', categoryN)
      }
      categoryMangaLinks.set(`${link.mangaId}|${link.categoryId}`, link)
    }
  }
  log(
    'category_manga',
    (
      await client.categoryManga.createMany({
        data: [...categoryMangaLinks.values()],
        skipDuplicates: true
      })
    ).count
  )

  // ---------------------------------------------------------------- chapters and pages
  const chapters = range(SEED_COUNTS.mangas).flatMap((mangaN) => {
    const total =
      mangaN === 1
        ? SEED_COUNTS.chaptersOfFirstManga
        : SEED_COUNTS.chaptersPerOtherManga

    return range(total).map((number) => {
      const index = chapterIndex(mangaN, number)

      return {
        id: seedId('chapter', index),
        slug: `chapter-${number}`,
        name: `Chapter ${number}`,
        number: String(number),
        volume: Math.ceil(number / 10),
        views: 0,
        mangaId: seedId('manga', mangaN),
        userId: SEED_USERS.admin.id,
        createdAt: seedDate(index)
      }
    })
  })
  log(
    'chapter',
    (await client.chapter.createMany({ data: chapters, skipDuplicates: true }))
      .count
  )

  const pages = range(TOTAL_CHAPTERS).flatMap((chapterN) =>
    range(SEED_COUNTS.pagesPerChapter).map((slug) => {
      const index = (chapterN - 1) * SEED_COUNTS.pagesPerChapter + slug

      return {
        id: seedId('page', index),
        image: `seed/chapter-${pad(chapterN, 3)}/page-${slug}.jpg`,
        slug,
        external: false,
        chapterId: seedId('chapter', chapterN),
        createdAt: seedDate(index)
      }
    })
  )
  log(
    'page',
    (await client.page.createMany({ data: pages, skipDuplicates: true })).count
  )

  // ---------------------------------------------------------------- posts
  const posts = range(SEED_COUNTS.posts).map((n) => ({
    id: seedId('post', n),
    userId: SEED_USERS.admin.id,
    title: postTitle(n),
    content: `Content of ${postTitle(n)}`,
    status: n % 2,
    mangaId: n <= SEED_COUNTS.mangas ? seedId('manga', n) : null,
    createdAt: seedDate(n)
  }))
  log(
    'posts',
    (await client.post.createMany({ data: posts, skipDuplicates: true })).count
  )

  // ---------------------------------------------------------------- ratings (aggregation tests)
  const ratings = range(SEED_COUNTS.ratingsOfFirstManga).map((n) => ({
    id: seedId('rating', n),
    score: (n % 5) + 1,
    userId: seedId('user', n),
    mangaId: seedId('manga', 1),
    createdAt: seedDate(n)
  }))
  log(
    'ratings',
    (await client.rating.createMany({ data: ratings, skipDuplicates: true }))
      .count
  )

  // ---------------------------------------------------------------- bookmarks and favorites (regular user)
  const statusesCycle = [
    'Reading',
    'Completed',
    'OnHold',
    'Planned',
    'Reading'
  ] as const

  const mangaBookmarks = range(5).map((n) => ({
    id: seedId('mangaBookmark', n),
    userId: SEED_USERS.user.id,
    mangaId: seedId('manga', n),
    status: statusesCycle[n - 1],
    createdAt: seedDate(n)
  }))
  log(
    'manga_bookmarks',
    (
      await client.mangaBookmark.createMany({
        data: mangaBookmarks,
        skipDuplicates: true
      })
    ).count
  )

  const mangaFavorites = range(3).map((n) => ({
    id: seedId('mangaFavorite', n),
    userId: SEED_USERS.user.id,
    mangaId: seedId('manga', n),
    createdAt: seedDate(n)
  }))
  log(
    'manga_favorite',
    (
      await client.mangaFavorite.createMany({
        data: mangaFavorites,
        skipDuplicates: true
      })
    ).count
  )

  await manager.disconnect()
  console.log('✅ E2E seed completed')
}

main().catch(async (error) => {
  console.error('❌ E2E seed failed')
  console.error(error)

  await PrismaManager.getInstance()
    .disconnect()
    .catch(() => undefined)

  process.exit(1)
})
