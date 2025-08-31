import { Expose } from 'class-transformer'
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MinLength
} from 'class-validator'

export class CreateUserDto {
  @Expose()
  @IsString()
  @Length(2, 150)
  @IsNotEmpty()
  username: string

  @Expose()
  @IsEmail()
  @IsNotEmpty()
  email: string

  @Expose()
  @MinLength(8)
  @IsString()
  @IsNotEmpty()
  password: string
}
