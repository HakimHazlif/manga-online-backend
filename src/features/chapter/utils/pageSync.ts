import AppError from '../../../utils/error/AppError'
import { IPage } from '../page/page.interface'
import { PageOrderEntryDto } from '../page/dto/sync-pages.dto'

type StoredPage = Pick<IPage, 'id' | 'slug' | 'image' | 'external'>

export interface PageSyncPlan {
  /** Existing pages missing from the order: their rows and files go. */
  removed: StoredPage[]
  /** Existing pages whose slug changes. */
  moved: { id: string; slug: number }[]
  /** New pages: `upload` is the index of the file in `images`. */
  added: { upload: number; slug: number }[]
}

const invalid = (message: string) => new AppError(message, 400)

/**
 * Validates the requested order against the chapter's pages and the number
 * of uploaded files, and plans the writes. The resulting slugs are always
 * `1..n` in the requested order.
 */
export const planPageSync = (
  existing: StoredPage[],
  order: PageOrderEntryDto[],
  uploadCount: number
): PageSyncPlan => {
  const byId = new Map(existing.map((page) => [page.id, page]))
  const keptIds = new Set<string>()
  const usedUploads = new Set<number>()
  const moved: PageSyncPlan['moved'] = []
  const added: PageSyncPlan['added'] = []

  order.forEach((entry, index) => {
    const slug = index + 1
    const hasId = entry.id !== undefined
    const hasUpload = entry.upload !== undefined

    if (hasId === hasUpload)
      throw invalid('كل عنصر في الترتيب يجب أن يحمل id أو upload فقط')

    if (entry.id !== undefined) {
      const page = byId.get(entry.id)

      if (!page) throw invalid('إحدى الصفحات لا تنتمي إلى هذا الفصل')
      if (keptIds.has(entry.id)) throw invalid('تكررت إحدى الصفحات في الترتيب')

      keptIds.add(entry.id)
      if (page.slug !== slug) moved.push({ id: page.id, slug })
      return
    }

    const upload = entry.upload
    if (upload === undefined || upload >= uploadCount)
      throw invalid('رقم إحدى الصور المرفوعة غير صالح')
    if (usedUploads.has(upload))
      throw invalid('تكررت إحدى الصور المرفوعة في الترتيب')

    usedUploads.add(upload)
    added.push({ upload, slug })
  })

  if (usedUploads.size !== uploadCount)
    throw invalid('كل صورة مرفوعة يجب أن تظهر في الترتيب')

  return {
    removed: existing.filter((page) => !keptIds.has(page.id)),
    moved,
    added
  }
}
