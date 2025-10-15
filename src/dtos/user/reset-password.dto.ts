import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, MinLength } from 'class-validator'

export class PasswordResetDto {
  @Expose()
  @MinLength(8)
  @IsString()
  @IsNotEmpty()
  password: string
}
