import { Theme } from '../enums/Theme.enum'

export class UpdateUserDto {
  username?: string
  providerId?: string
  bio?: string
  avatar?: string
  theme?: Theme
  notify?: number
}
