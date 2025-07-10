import { populateRelatedIds } from './handleFactory'

export const getAuthorManga = populateRelatedIds(
  'author_manga',
  'where author_id = ? AND type = ?',
  'manga',
  'manga_id',
  'No manga found for this author'
)
