import { Expose } from 'class-transformer'
import { IsEmail, IsNotEmpty } from 'class-validator'

export class ForgetPasswordDto {
  @Expose()
  @IsNotEmpty()
  email?: string
}
