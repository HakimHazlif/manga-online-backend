import { Exclude, Expose, Transform, Type } from 'class-transformer'
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsNumberString,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Length,
  Matches,
  Min,
  ValidateNested
} from 'class-validator'
import { CreatePageDto } from '../page/dto/create-page.dto'

export class CreateChapterDto {
  @Expose()
  @IsOptional()
  @Length(3, 250)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string | null

  @Expose()
  @IsOptional()
  @Length(3, 250)
  @IsString()
  name: string | null

  @Expose()
  @IsNotEmpty()
  @IsNumber() // including decimal and integare
  @Min(0)
  number: number

  @Expose()
  @IsOptional()
  @IsPositive()
  @IsInt()
  volume: number | null

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  mangaId: string

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  userId: string

  @Expose()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreatePageDto)
  @IsArray()
  pages: CreatePageDto[]

  static createUpdateDto() {
    class UpdateChapterDto extends CreateChapterDto {
      @Expose()
      @IsNotEmpty()
      @IsNumber()
      @Min(0)
      number: number

      @Expose()
      @IsOptional()
      @IsUUID()
      mangaId: string

      @Expose()
      @IsOptional()
      @IsUUID()
      userId: string

      @Exclude()
      pages: CreatePageDto[]
    }

    return UpdateChapterDto
  }
}
