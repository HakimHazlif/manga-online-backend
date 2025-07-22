import { addAll, addOne, deleteOne, getOne, updateOne } from './handleFactory'

export const getPage = getOne({
  table: 'page',
  whereClause: 'WHERE id = ?',
  errorMessage: 'No page found'
})
export const addPages = addAll('page', 'pages', 'image', true, 'chapter_id')
export const addOnePage = addOne('page', 'page')
export const updateOnePage = updateOne('page', 'page')
export const deleteOnePage = deleteOne('page', 'page', 'WHERE id = ?')
export const deleteChapterPages = deleteOne(
  'page',
  'page',
  'WHERE chapter_id = ?',
  true
)
