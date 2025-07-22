export type Page = {
  id?: number
  image: string | null
  slug: number
  external: number
  chapter_id: number
  created_at?: string
  updated_at?: string
}

export type Chapter = {
  id: number
  name: string | null
  slug: string | null
  number: string
  volume: number | null
  manga_id: number
  user_id: number
  created_at: string
  updated_at: string
  pages?: Page[]
}
