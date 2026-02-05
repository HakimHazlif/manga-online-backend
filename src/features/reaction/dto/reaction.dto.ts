import { Expose } from 'class-transformer'
import { ReactionTypes } from '../../../types/reactionType.enum'
import { IsEnum, IsNotEmpty } from 'class-validator'

export class ReactionDto {
  @Expose()
  @IsNotEmpty()
  @IsEnum(ReactionTypes)
  reactionType: ReactionTypes
}
