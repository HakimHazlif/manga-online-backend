export type UserType = {
  id: number
  username: string
  email: string
  bio?: string | null
  password?: string | null
  avatar?: string
  theme?: string
  notify?: number
  role?: string
  status?: string
  created_at?: string
  updated_at?: string
  last_login?: string
}
