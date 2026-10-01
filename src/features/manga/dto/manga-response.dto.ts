import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString
} from 'class-validator'

export class MnagaResponseDto {
  @IsNotEmpty()
  @IsString()
  id: string

  @IsNotEmpty()
  @IsString()
  name: string

  @IsNotEmpty()
  @IsString()
  slug: string

  @IsNotEmpty()
  @IsNumber()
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

  @IsNumber()
  typeId: number | null

  @IsNotEmpty()
  @IsNumber()
  userId: number

  @IsString()
  createdAt: Date

  @IsString()
  updatedAt: Date
}
