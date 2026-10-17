import { Expose } from 'class-transformer'
import { IsString, Length } from 'class-validator'

export class SearchQuery {
  @Expose()
  @IsString()
  @Length(2, 200)
  q: string
}
