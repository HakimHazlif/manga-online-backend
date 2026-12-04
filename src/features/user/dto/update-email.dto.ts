import { Expose } from 'class-transformer'
import { IsEmail, IsNotEmpty, IsString } from 'class-validator'

export class UpdateEmailDto {
  @Expose()
  @IsNotEmpty()
  @IsEmail()
  email: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  currentPassword: string
}
