import { addAll, deleteOne, getOne, updateOne } from './handleFactory'

export const getPage = getOne('page', 'WHERE id = ?', 'No page found')
export const addPages = addAll('page', 'pages', 'image', true, 'chapter_id')
export const updateOnePage = updateOne('page', 'page', [
  'id',
  'created_at',
  'updated_at',
  'chapter_id'
])
export const deleteTaregtPages = deleteOne(
  'page',
  'page',
  'WHERE chapter_id = ?',
  true
)
