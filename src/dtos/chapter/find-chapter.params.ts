import { IsOptional } from 'class-validator'

export class FindChapterParams {
  @IsOptional()
  slug?: string

  @IsOptional()
  name?: string

  @IsOptional()
  number?: string

  @IsOptional()
  volume?: string

  @IsOptional()
  views?: string

  @IsOptional()
  mangaId?: string

  @IsOptional()
  userId?: string
}
