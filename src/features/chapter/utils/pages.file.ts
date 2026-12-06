import path from 'path'
import { randomUUID } from 'crypto'
import { mkdir, rename, rm, unlink } from 'fs/promises'
import sharp from 'sharp'
import AppError from '../../../utils/error/AppError'
import { isPathSegment } from '../../../utils/isPathSegment'

export const MANGA_IMAGES_ROOT = path.join(
  process.cwd(),
  'public',
  'img',
  'manga'
)

/** Mirrors `@ArrayMaxSize(500)` of `CreateChapterDto`. */
export const MAX_CHAPTER_PAGES = 500

/** Pages keep their reading resolution; only larger images are reduced. */
const PAGE_MAX_WIDTH = 1600

// readFile errors that mean "there is no such file". Anything else is a server fault.
export const MISSING_FILE_CODES = new Set([
  'ENOENT',
  'ENOTDIR',
  'EISDIR',
  'ENAMETOOLONG',
  'ERR_INVALID_ARG_VALUE'
])

/**
 * The folder of a chapter's page files. Throws when a slug would leave
 * `MANGA_IMAGES_ROOT`.
 */
export const chapterDirectory = (
  mangaSlug: string,
  chapterSlug: string
): string => {
  if (!isPathSegment(mangaSlug) || !isPathSegment(chapterSlug))
    throw new AppError('مسار صور الفصل غير صالح', 400)

  const directory = path.resolve(MANGA_IMAGES_ROOT, mangaSlug, chapterSlug)

  if (!directory.startsWith(MANGA_IMAGES_ROOT + path.sep))
    throw new AppError('مسار صور الفصل غير صالح', 400)

  return directory
}

/**
 * Converts each image to WebP and writes it to `directory`, in order.
 * Returns the file names, in the same order. If any image fails, the
 * files already written are removed and the error is rethrown.
 */
export const writePageImages = async (
  directory: string,
  images: Express.Multer.File[]
): Promise<string[]> => {
  await mkdir(directory, { recursive: true })

  const written: string[] = []

  try {
    // One at a time: a chapter can hold hundreds of large images.
    for (const image of images) {
      const fileName = `${randomUUID()}.webp`

      await sharp(image.buffer)
        .rotate()
        .resize({ width: PAGE_MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: 85 })
        .toFile(path.join(directory, fileName))

      written.push(fileName)
    }
  } catch (error) {
    await removePageFiles(directory, written)
    throw new AppError('تعذرت معالجة إحدى صور الصفحات', 400)
  }

  return written
}

/** Removes page files; missing files are ignored. Never throws. */
export const removePageFiles = async (
  directory: string,
  fileNames: string[]
): Promise<void> => {
  await Promise.all(
    fileNames.map(async (fileName) => {
      try {
        // Only the file name is used: a stored path cannot leave the folder.
        await unlink(path.join(directory, path.basename(fileName)))
      } catch (error) {
        const { code } = error as NodeJS.ErrnoException
        if (!code || !MISSING_FILE_CODES.has(code))
          console.warn(`[pages] could not remove ${fileName}`, error)
      }
    })
  )
}

/** Removes a chapter folder and its files. Never throws. */
export const removeChapterDirectory = async (
  directory: string
): Promise<void> => {
  try {
    await rm(directory, { recursive: true, force: true })
  } catch (error) {
    console.warn(`[pages] could not remove ${directory}`, error)
  }
}

/**
 * Renames a chapter folder. A missing source folder is not an error
 * (the chapter may have external pages only).
 */
export const moveChapterDirectory = async (
  from: string,
  to: string
): Promise<void> => {
  try {
    await rename(from, to)
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    if (code === 'ENOENT') return
    if (code === 'ENOTEMPTY' || code === 'EEXIST')
      throw new AppError('يوجد مجلد صور بهذا المعرّف مسبقا', 409)
    throw error
  }
}
