import { addAll, addOne, deleteOne, getOne, updateOne } from './handleFactory'

export const getPage = getOne('page', 'WHERE id = ?', 'No page found')
export const addPages = addAll('page', 'pages', 'image', true, 'chapter_id')
export const addOnePage = addOne('page', 'page')
export const updateOnePage = updateOne('page', 'page', [
  'id',
  'created_at',
  'updated_at',
  'chapter_id'
])
export const deleteOnePage = deleteOne('page', 'page', 'WHERE id = ?')
export const deleteChapterPages = deleteOne(
  'page',
  'page',
  'WHERE chapter_id = ?',
  true
)
