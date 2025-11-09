import { Expose } from 'class-transformer'
import { IsInt, IsNotEmpty, Max, Min } from 'class-validator'

export class RatingBodyDto {
  @Expose()
  @IsNotEmpty()
  @IsInt()
  @Max(5)
  @Min(1)
  score: number
}
