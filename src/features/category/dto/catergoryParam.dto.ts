import { Expose } from 'class-transformer'
import { IsNotEmpty, IsUUID } from 'class-validator'

export class FindMangaByCategoryId {
  @Expose()
  @IsNotEmpty()
  @IsUUID()
  id: string
}
