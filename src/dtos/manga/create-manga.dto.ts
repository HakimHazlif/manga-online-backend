import { Exclude, Expose } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Length
} from 'class-validator'

export class CreateMangaDto {
  @Expose()
  @Length(2, 250)
  @IsNotEmpty()
  @IsString()
  name: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(2, 250)
  slug: string

  @Expose()
  @IsNotEmpty()
  @IsInt()
  @IsPositive()
  statusId: number

  @Expose()
  @IsOptional()
  @Length(3, 250)
  author: string | null

  @Expose()
  @IsOptional()
  @Length(2, 250)
  otherNames: string | null

  @Expose()
  @IsOptional()
  @Length(4, 20)
  releaseDate: string | null

  @Expose()
  @IsOptional()
  @Length(10, 5000)
  summary: string | null

  @Expose()
  @IsOptional()
  @IsIn([0, 1])
  cover: number

  @Expose()
  @IsOptional()
  @IsIn([0, 1])
  hot: number

  @Expose()
  @IsOptional()
  @IsIn([0, 1])
  caution: number

  @Expose()
  @IsOptional()
  @Length(3, 250)
  bulkStatus: string | null

  @Expose()
  @IsOptional()
  @Length(3, 250)
  artist: string | null

  @Expose()
  @IsOptional()
  @IsPositive()
  @IsInt()
  typeId: number | null

  @Expose()
  @IsNotEmpty()
  @IsInt()
  @IsPositive()
  userId: number

  static createUpdateDto() {
    class UpdateChapterDto extends CreateMangaDto {
      @Expose()
      @Length(2, 250)
      @IsOptional()
      @IsString()
      name: string

      @Expose()
      @IsOptional()
      @IsString()
      @Length(2, 250)
      slug: string

      @Expose()
      @IsOptional()
      @IsInt()
      @IsPositive()
      statusId: number

      @Exclude() // even when we added @Exclude, the validate function still check it
      @IsOptional() // that's why I added this optional decorator
      userId: number
    }
    return UpdateChapterDto
  }
}
