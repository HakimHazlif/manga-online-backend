export interface IPage {
  id: number

  image: string | null

  slug: number

  external: boolean

  chapterId: number

  createdAt: Date

  updatedAt: Date

  chapter: IChapter
}
