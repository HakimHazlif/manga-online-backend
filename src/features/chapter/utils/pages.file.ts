import path from 'path'

export const MANGA_IMAGES_ROOT = path.join(
  process.cwd(),
  'public',
  'img',
  'manga'
)

// readFile errors that mean "there is no such file". Anything else is a server fault.
export const MISSING_FILE_CODES = new Set([
  'ENOENT',
  'ENOTDIR',
  'EISDIR',
  'ENAMETOOLONG',
  'ERR_INVALID_ARG_VALUE'
])
