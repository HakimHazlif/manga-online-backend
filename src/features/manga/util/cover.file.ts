import path from 'path'
import { randomUUID } from 'crypto'
import { mkdir, rename, unlink } from 'fs/promises'
import sharp from 'sharp'
import AppError from '../../../utils/error/AppError'
import { isPathSegment } from '../../../utils/isPathSegment'
import {
  MANGA_IMAGES_ROOT,
  MISSING_FILE_CODES
} from '../../chapter/utils/pages.file'

export const COVER_FILE_NAME = 'cover.webp'

/** Covers keep a portrait card size; larger images are reduced. */
const COVER_MAX_WIDTH = 700

/** The manga folder, shared with chapter folders. Guards against traversal. */
export const mangaDirectory = (mangaSlug: string): string => {
  if (!isPathSegment(mangaSlug))
    throw new AppError('مسار غلاف المانجا غير صالح', 400)

  const directory = path.resolve(MANGA_IMAGES_ROOT, mangaSlug)

  if (!directory.startsWith(MANGA_IMAGES_ROOT + path.sep))
    throw new AppError('مسار غلاف المانجا غير صالح', 400)

  return directory
}

export const coverPath = (mangaSlug: string): string =>
  path.join(mangaDirectory(mangaSlug), COVER_FILE_NAME)

/**
 * Converts the upload to WebP and writes it next to the final cover under a
 * temporary name. Call `publishCover` after the database commit.
 */
export const writeTempCover = async (
  mangaSlug: string,
  image: Express.Multer.File
): Promise<string> => {
  const directory = mangaDirectory(mangaSlug)
  await mkdir(directory, { recursive: true })

  const tempPath = path.join(directory, `cover.${randomUUID()}.tmp.webp`)

  try {
    await sharp(image.buffer)
      .rotate()
      .resize({ width: COVER_MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(tempPath)
  } catch (error) {
    throw new AppError('تعذرت معالجة صورة الغلاف', 400)
  }

  return tempPath
}

/** Atomically replaces the cover with the temporary file. */
export const publishCover = async (
  tempPath: string,
  mangaSlug: string
): Promise<void> => {
  await rename(tempPath, coverPath(mangaSlug))
}

/** Removes a file; missing files are ignored. Never throws. */
export const removeFile = async (filePath: string): Promise<void> => {
  try {
    await unlink(filePath)
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    if (!code || !MISSING_FILE_CODES.has(code))
      console.warn(`[cover] could not remove ${filePath}`, error)
  }
}

/** Moves the cover to another manga folder. Missing cover is not an error. */
export const moveCover = async (
  fromSlug: string,
  toSlug: string
): Promise<void> => {
  try {
    await mkdir(mangaDirectory(toSlug), { recursive: true })
    await rename(coverPath(fromSlug), coverPath(toSlug))
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    if (code === 'ENOENT') return
    console.warn(`[cover] could not move ${fromSlug} -> ${toSlug}`, error)
  }
}
