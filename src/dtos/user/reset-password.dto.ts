import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, MinLength } from 'class-validator'

export class ResetPasswordDto {
  @Expose()
  @MinLength(8)
  @IsString()
  @IsNotEmpty()
  password: string
}
