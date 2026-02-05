import { Exclude, Expose, Transform, Type } from 'class-transformer'
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  ValidateNested
} from 'class-validator'
import { CreatePageDto } from '../page/dto/create-page.dto'

export class CreateChapterDto {
  @Expose()
  @IsOptional()
  @Length(3, 250)
  @IsString()
  slug: string | null

  @Expose()
  @IsOptional()
  @Length(3, 250)
  @IsString()
  name: string | null

  @Expose()
  @IsPositive()
  @IsInt()
  @IsNotEmpty()
  number: number

  @Expose()
  @IsOptional()
  @IsPositive()
  @IsInt()
  volume: number | null

  @Expose()
  @IsPositive()
  @IsInt()
  @IsNotEmpty()
  mangaId: number

  @Expose()
  @IsPositive()
  @IsInt()
  @IsNotEmpty()
  userId: number

  @Expose()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreatePageDto)
  @IsArray()
  pages: CreatePageDto[]

  static createUpdateDto() {
    class UpdateChapterDto extends CreateChapterDto {
      @Expose()
      @IsPositive()
      @IsInt()
      @IsOptional()
      number: number

      @Expose()
      @IsPositive()
      @IsInt()
      @IsOptional()
      mangaId: number

      @Expose()
      @IsOptional()
      userId: number

      @Exclude()
      pages: CreatePageDto[]
    }

    return UpdateChapterDto
  }
}
