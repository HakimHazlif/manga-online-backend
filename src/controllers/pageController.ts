import { addAll, deleteOne } from './handleFactory'

export const addPages = addAll('page', 'pages', 'image', true, 'chapter_id')
export const deleteTaregtPages = deleteOne(
  'page',
  'page',
  'WHERE chapter_id = ?',
  true
)
