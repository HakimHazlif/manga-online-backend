import { Expose } from 'class-transformer'
import { IsEmail, IsNotEmpty, IsString } from 'class-validator'

export class UpdateEmailDto {
  @Expose()
  @IsEmail()
  @IsNotEmpty()
  email: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  currentPassword: string
}
