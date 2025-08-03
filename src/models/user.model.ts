import Query from '../utils/query'
import pool from '../database'
import { UserType } from '../types/user.types'

const User = new Query<UserType>('users', pool)

export default User
