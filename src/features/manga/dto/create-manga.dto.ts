import { Exclude, Expose } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Length,
  Matches
} from 'class-validator'

export class CreateMangaDto {
  @Expose()
  @IsNotEmpty()
  @Length(2, 250)
  @IsString()
  name: string

  @Expose()
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  statusId: number

  @Expose()
  @IsOptional()
  @Length(2, 250)
  author: string | null

  @Expose()
  @IsOptional()
  @Length(2, 250)
  otherNames: string | null

  // TODO: add a regex to accept the numbers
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
  @Length(2, 250)
  artist: string | null

  @Expose()
  @IsOptional()
  @IsUUID()
  typeId: string | null

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  userId: string

  static createUpdateDto() {
    class UpdateMangaDto extends CreateMangaDto {
      @Expose()
      @IsOptional()
      @Length(2, 250)
      @IsString()
      name: string

      @Expose()
      @IsOptional()
      @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      slug: string

      @Expose()
      @IsOptional()
      @IsUUID()
      statusId: number

      @Exclude() // even when we added @Exclude, the validate function still check it
      @IsOptional() // that's why I added this optional decorator
      userId: string
    }
    return UpdateMangaDto
  }
}
