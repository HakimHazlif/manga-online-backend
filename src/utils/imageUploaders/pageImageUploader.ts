import { ImageUploader } from './ImageUploader'
import { MAX_CHAPTER_PAGES } from '../../features/chapter/utils/pages.file'

/**
 * Keeps chapter page images in memory. The service converts and writes them
 * once it knows the manga and chapter slugs (see `writePageImages`).
 */
export class PageImageUploader extends ImageUploader {
  public uploadPageImages = this.imageUpload.array('images', MAX_CHAPTER_PAGES)
}
