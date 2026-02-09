import { Expose } from 'class-transformer'
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MinLength
} from 'class-validator'
import { OAuthProviders } from '../oauth/enums/OAuthProviders.enum'

export class CreateUserDto {
  @Expose()
  @IsString()
  @Length(2, 150)
  @IsNotEmpty()
  username: string

  @Expose()
  @IsEmail()
  @IsNotEmpty()
  email: string

  @Expose()
  @MinLength(8)
  @IsString()
  @IsNotEmpty()
  password: string
}

export interface CreateUserViaOAuthDto {
  username: string
  email?: string
  providerId: string
  avatar: string
  authProvider: OAuthProviders
  isVerified: boolean
}
