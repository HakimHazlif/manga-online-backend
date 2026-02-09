import { Theme } from '../../../types/user.enum'

export class UpdateUserDto {
  username?: string
  providerId?: string
  bio?: string
  avatar?: string
  theme?: Theme
  notify?: number
}
