/**
 * Single source of truth for the e2e seed.
 *
 * Both `seed.ts` (which writes the rows) and the test files (which read
 * them) import from here, so a test never hardcodes an id or a count.
 *
 * Every id is DETERMINISTIC: the same row always gets the same UUID, so a
 * test can ask for `seedId('manga', 1)` without querying the database first.
 *
 * Ordering convention: `createdAt` grows with the index (row 1 is the oldest,
 * row N the newest). The default sort is `createdAt DESC`, so the first item
 * of a default list is the LAST seeded row.
 */

const ENTITY_PREFIX = {
  role: 1,
  permission: 2,
  permissionRole: 3,
  user: 4,
  status: 5,
  comictype: 6,
  category: 7,
  author: 8,
  manga: 9,
  chapter: 10,
  page: 11,
  post: 12,
  rating: 13,
  mangaBookmark: 14,
  mangaFavorite: 15
} as const

export type SeedEntity = keyof typeof ENTITY_PREFIX

/** Deterministic, valid v4-shaped UUID (passes `@IsUUID()`). `n` starts at 1. */
export const seedId = (entity: SeedEntity, n: number): string =>
  `${ENTITY_PREFIX[entity].toString(16).padStart(8, '0')}-0000-4000-8000-${n
    .toString(16)
    .padStart(12, '0')}`

export const pad = (n: number, size = 2): string =>
  String(n).padStart(size, '0')

/** Row `n` is created `n` minutes after 2024-01-01T00:00:00Z. */
export const seedDate = (n: number): Date =>
  new Date(Date.UTC(2024, 0, 1, 0, 0, 0) + n * 60_000)

// ---------------------------------------------------------------- counts

export const SEED_COUNTS = {
  roles: 3,
  users: 55,
  statuses: 4,
  comictypes: 5,
  categories: 55,
  authors: 60,
  mangas: 60,
  posts: 55,
  /** manga #1 has many chapters, to test chapter pagination */
  chaptersOfFirstManga: 60,
  /** every other manga has this many chapters */
  chaptersPerOtherManga: 2,
  pagesPerChapter: 3,
  /** users 1..N rate manga #1 */
  ratingsOfFirstManga: 10
} as const

export const TOTAL_CHAPTERS =
  SEED_COUNTS.chaptersOfFirstManga +
  (SEED_COUNTS.mangas - 1) * SEED_COUNTS.chaptersPerOtherManga

export const TOTAL_PAGES = TOTAL_CHAPTERS * SEED_COUNTS.pagesPerChapter

// ---------------------------------------------------------------- roles

export const SEED_ROLES = {
  admin: { id: seedId('role', 1), name: 'Admin', slug: 'admin' },
  user: { id: seedId('role', 2), name: 'User', slug: 'user' },
  guest: { id: seedId('role', 3), name: 'Guest', slug: 'guest' }
} as const

// ---------------------------------------------------------------- permissions

/**
 * Every permission of the application, spelled exactly as the routes pass it
 * to `restrictTo('...')`. The Admin role receives all of them; User and Guest
 * receive none. When a route uses a new permission, add it here.
 */
export const PERMISSION_ACTIONS = [
  'add_manga',
  'edit_manga',
  'edit_any_manga',
  'delete_manga',
  'delete_any_manga',
  'manage_hot_manga',
  'add_author',
  'edit_author',
  'edit_any_author',
  'manage_categories',
  'add_category',
  'edit_category',
  'edit_any_category',
  'delete_category',
  'delete_any_category',
  'add_chapter',
  'add_chapter_to_any_manga',
  'edit_chapter',
  'edit_any_chapter',
  'delete_chapter',
  'delete_any_chapter',
  'add_comment',
  'edit_comment',
  'delete_comment',
  'view_all_comments',
  'view_all_pemissions',
  'bind_permission',
  'unbind_permission',
  'add_post',
  'view_all_users',
  'edit_user',
  'delete_user'
] as const

// ---------------------------------------------------------------- users

/** Plain-text password of EVERY seeded user. E2E only: never reuse it. */
export const SEED_PASSWORD = 'Password123!'

export const seedUser = (n: number) => ({
  id: seedId('user', n),
  username: `seed_user_${pad(n)}`,
  email: `seed.user.${pad(n)}@e2e.test`
})

/** The three named users used by most tests. */
export const SEED_USERS = {
  admin: {
    id: seedId('user', 1),
    username: 'seed_admin',
    email: 'seed.admin@e2e.test'
  },
  /** verified, role User (no permissions) */
  user: {
    id: seedId('user', 2),
    username: 'seed_regular',
    email: 'seed.regular@e2e.test'
  },
  /** role User, `isVerified = false`: cannot log in until confirmed */
  unverified: {
    id: seedId('user', 3),
    username: 'seed_unverified',
    email: 'seed.unverified@e2e.test'
  }
} as const

// ---------------------------------------------------------------- reference data

export const SEED_STATUSES = ['Ongoing', 'Completed', 'Hiatus', 'Cancelled']
export const SEED_COMICTYPES = ['Manga', 'Manhwa', 'Manhua', 'Webtoon', 'Comic']

// ---------------------------------------------------------------- names

export const categoryName = (n: number) => `Seed Category ${pad(n)}`
export const categorySlug = (n: number) => `seed-category-${pad(n)}`
export const authorName = (n: number) => `Seed Author ${pad(n)}`
export const mangaName = (n: number) => `Seed Manga ${pad(n)}`
export const mangaSlug = (n: number) => `seed-manga-${pad(n)}`
export const postTitle = (n: number) => `Seed Post ${pad(n)}`

// ---------------------------------------------------------------- chapters

/** Global 1-based index of chapter `number` (1-based) of manga `manga` (1-based). */
export const chapterIndex = (manga: number, number: number): number =>
  manga === 1
    ? number
    : SEED_COUNTS.chaptersOfFirstManga +
      (manga - 2) * SEED_COUNTS.chaptersPerOtherManga +
      number

export const chapterSeedId = (manga: number, number: number): string =>
  seedId('chapter', chapterIndex(manga, number))

// ---------------------------------------------------------------- relations worth knowing

/**
 * - Author #1 is linked as `Author` to ALL mangas (pagination of /author/:id/type/Author/manga).
 * - Category #1 is linked to ALL mangas (pagination of /category/:id/manga).
 * - Manga #1 has `chaptersOfFirstManga` chapters.
 * - The regular user bookmarked mangas 1..5 and favorited mangas 1..3.
 */
export const SEED_HOT_SPOTS = {
  authorWithAllManga: seedId('author', 1),
  categoryWithAllManga: seedId('category', 1),
  mangaWithManyChapters: seedId('manga', 1)
} as const
