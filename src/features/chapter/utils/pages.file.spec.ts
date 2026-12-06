import path from 'path'
import { chapterDirectory, MANGA_IMAGES_ROOT } from './pages.file'

describe('chapterDirectory', () => {
  it('stays inside the manga images root', () => {
    expect(chapterDirectory('one-piece', 'chapter-1')).toBe(
      path.join(MANGA_IMAGES_ROOT, 'one-piece', 'chapter-1')
    )
  })

  it.each([
    ['..', 'chapter-1'],
    ['one-piece', '../x'],
    ['one-piece', 'a/b'],
    ['', 'chapter-1']
  ])('rejects %j/%j with 400', (manga, chapter) => {
    expect(() => chapterDirectory(manga, chapter)).toThrow(
      expect.objectContaining({ statusCode: 400 })
    )
  })
})
