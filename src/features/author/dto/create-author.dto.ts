import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateAuthorDto {
  @Expose()
  @Length(4, 100)
  @IsNotEmpty()
  @IsString()
  name: string
}
