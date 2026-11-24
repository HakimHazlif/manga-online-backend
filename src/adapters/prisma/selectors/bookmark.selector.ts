export const bookmarkSelector = {
  id: true,
  userId: true,
  status: true
}

export const chapterBookmarkSelector = {
  ...bookmarkSelector,
  chapterId: true
}

export const mangaBookmarkSelector = {
  ...bookmarkSelector,
  mangaId: true
}
