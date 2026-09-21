import { Theme } from '../enums/Theme.enum'
import { IUser } from '../user.interface'

export class UpdateUserDto implements Partial<IUser> {
  username?: string
  providerId?: string
  bio?: string
  avatar?: string
  theme?: Theme
  notify?: boolean
  verificationToken?: string | null
  pendingEmail?: string | null
  emailChangeToken?: string | null
}
