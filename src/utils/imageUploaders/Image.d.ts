import multer, { FileFilterCallback } from 'multer'
import HttpRequest from '../../common/interfaces/HttpRequest'

export interface Image {
  fileFilter: (
    req: HttpRequest,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ) => void
  imageUpload: multer.Multer
}
