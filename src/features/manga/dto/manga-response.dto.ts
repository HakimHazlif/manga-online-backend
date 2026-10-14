import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches
} from 'class-validator'

export class MnagaResponseDto {
  @IsNotEmpty()
  @IsUUID()
  id: string

  @IsNotEmpty()
  @IsString()
  name: string

  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string

  @IsNotEmpty()
  @IsUUID()
  statusId: number

  @IsOptional()
  @IsString()
  author: string | null

  @IsOptional()
  @IsString()
  artist: string | null

  @IsOptional()
  @IsString()
  otherName: string | null

  @IsOptional()
  @IsString()
  releaseDate: string | null

  @IsOptional()
  @IsString()
  summary: string | null

  @IsBoolean()
  cover: boolean

  @IsBoolean()
  hot: boolean

  @IsBoolean()
  caution: boolean

  @IsNumber()
  views: number | null

  @IsString()
  bulkStatus: string | null

  @IsUUID()
  typeId: number | null

  @IsNotEmpty()
  @IsUUID()
  userId: number

  // TODO: add @IsDateString for all Date field, with testing
  @IsDateString()
  createdAt: Date

  @IsDateString()
  updatedAt: Date
}
