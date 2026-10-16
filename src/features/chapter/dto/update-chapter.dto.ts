import { Exclude, Expose } from 'class-transformer'
import { IsNotEmpty, IsNumber, Min } from 'class-validator'
import { CreatePageDto } from '../page/dto/create-page.dto'

export class UpdateChapterDto {
  @Expose()
  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  number: number

  @Exclude()
  pages: CreatePageDto[]
}
