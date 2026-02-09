import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class UpdateUsernameDto {
  @Expose()
  @IsNotEmpty()
  @Length(4, 150)
  @IsString()
  username: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  currentPassword: string
}
