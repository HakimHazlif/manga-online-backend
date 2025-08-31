import { Expose } from 'class-transformer'
import { IsEmail, IsNotEmpty, IsString, Min } from 'class-validator'

export class CreateUserDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  username: string

  @Expose()
  @IsNotEmpty()
  @IsEmail()
  email: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  @Min(8)
  password: string
}
