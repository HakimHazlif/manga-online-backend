import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, MinLength } from 'class-validator'

export class UpdatePasswordDto {
  @Expose()
  @MinLength(8)
  @IsString()
  @IsNotEmpty()
  currentPassword: string

  @Expose()
  @MinLength(8)
  @IsString()
  @IsNotEmpty()
  newPassword: string
}
