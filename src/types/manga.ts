export type Manga = {
  id: number
  name: string
  slug: string
  status_id: number | null
  author: string | null
  otherNames: string | null
  releaseDate: string | null
  summary: string | null
  cover: number | null
  hot: number | null
  caution: number
  views: number
  bulkStatus: string | null
  artist: string | null
  type_id: number | null
  user_id: number
  created_at: string
  updated_at: string
}
