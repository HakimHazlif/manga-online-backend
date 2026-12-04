export interface IPage {
  id: string

  image: string | null

  slug: number

  external: boolean

  chapterId: string

  createdAt: Date

  updatedAt: Date

  chapter: IChapter
}
