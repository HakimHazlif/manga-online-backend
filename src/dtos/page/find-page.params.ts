import { IsBoolean, IsNumber, IsOptional } from 'class-validator'

export class FindPageParams {
  @IsOptional()
  image?: string | null

  @IsOptional()
  @IsNumber()
  slug?: number

  @IsOptional()
  @IsBoolean()
  external?: boolean

  @IsOptional()
  @IsNumber()
  chapterId?: number
}
