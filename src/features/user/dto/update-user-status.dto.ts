import { Expose } from 'class-transformer'
import { IsEnum, IsNotEmpty } from 'class-validator'
import { UserStatus } from '../enums/UserStatus.enum'

export class UpdateUserStatusDto {
  @Expose()
  @IsNotEmpty()
  @IsEnum(UserStatus)
  status: UserStatus
}
