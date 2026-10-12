export const bookmarkSelector = {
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
