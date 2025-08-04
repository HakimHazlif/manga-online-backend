import Query from '../utils/query'
import pool from '../database'

export interface UserType {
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

const User = new Query<UserType>('users', pool)

export default User
