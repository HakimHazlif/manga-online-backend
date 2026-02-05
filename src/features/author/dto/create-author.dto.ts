import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateAuthorDto {
  @Expose()
  @Length(4, 60)
  @IsNotEmpty()
  @IsString()
  name: string
}
