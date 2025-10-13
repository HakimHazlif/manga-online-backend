import { Expose } from 'class-transformer'
import { IsEmail, IsNotEmpty } from 'class-validator'

export class UpdateEmailDto {
  @Expose()
  @IsEmail()
  @IsNotEmpty()
  email: string
}
