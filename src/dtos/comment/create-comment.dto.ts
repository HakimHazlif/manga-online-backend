import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateCommentDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(1, 1000)
  content: string
}
