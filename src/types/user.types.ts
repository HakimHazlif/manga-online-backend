export enum Theme {
  dark = 'dark',
  light = 'light'
}

export enum UserStatus {
  active = 'active',
  unactive = 'inactive'
}

export type UserType = {
  id: number
  username: string
  email: string
  bio?: string
  password?: string
  avatar?: string
  theme?: string
  notify?: number
  role_id?: string
  status?: string
  created_at?: string
  updated_at?: string
  last_login?: string
}

export type EmbeddedUser = {
  id: number
  username: string
  email?: string
  bio?: string
  avatar?: string
  theme?: string
  notify?: number
  role_id?: string
  status?: string
  created_at?: string
  updated_at?: string
  last_login?: string
}
