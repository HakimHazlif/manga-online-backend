import { ImageUploader } from './ImageUploader'

/**
 * Keeps the single manga cover in memory. The service converts it to WebP
 * and writes it once it knows the manga slug (see `writeTempCover`).
 */
export class CoverImageUploader extends ImageUploader {
  public uploadCover = this.imageUpload.single('cover')
}
