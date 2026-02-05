import { Expose } from 'class-transformer'
import { IsInt, IsNotEmpty, IsNumber, Max, Min } from 'class-validator'

export class RatingBodyDto {
  @Expose()
  @IsNotEmpty()
  @IsNumber()
  @Max(5)
  @Min(0.5)
  score: number
}
