import { Expose } from 'class-transformer'
import { IsEmail, IsNotEmpty, IsString } from 'class-validator'

export class PasswordForgetDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  email?: string
}
