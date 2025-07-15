import { addOne, deleteOne, getAll, getOne, updateOne } from './handleFactory'

export const getChapters = getAll('chapter')
export const getChaptersOfManga = getAll('chapter', 'WHERE manga_id = ?', true)
export const getTargetChapter = getOne(
  'chapter',
  'WHERE id = ?',
  'No chapter found',
  false,
  'page',
  'WHERE chapter_id = ? ORDER BY slug ASC',
  'No page found for this chapter'
)
export const addChapter = addOne(
  'chapter',
  'chapter',
  'page',
  'pages',
  'chapter_id'
)
export const updateChapter = updateOne('chapter', 'chapter')
export const deleteTaregtPages = deleteOne(
  'page',
  'page',
  'WHERE chapter_id = ?',
  true
)
export const deleteChapter = deleteOne('chapter', 'chapter', 'WHERE id = ?')
