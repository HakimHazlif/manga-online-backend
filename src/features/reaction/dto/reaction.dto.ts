import { Expose } from 'class-transformer'
import { ReactionTypes } from '../enums/ReactionType'
import { IsEnum, IsNotEmpty } from 'class-validator'

export class ReactionDto {
  @Expose()
  @IsNotEmpty()
  @IsEnum(ReactionTypes)
  reactionType: ReactionTypes
}
