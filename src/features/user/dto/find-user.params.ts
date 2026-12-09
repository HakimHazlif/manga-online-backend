import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength
} from 'class-validator'
import { Expose, Transform } from 'class-transformer'
import { Theme } from '../enums/Theme.enum'
import { UserStatus } from '../enums/UserStatus.enum'
import { FindParams } from '../../../common/filter.params'

const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' || value === true
    ? true
    : value === 'false' || value === false
      ? false
      : value

export class FindUserParams extends FindParams {
  /** One search box: matches users whose username or email contains it. */
  @Expose()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  q?: string

  /** Matches users whose username contains this text. */
  @Expose()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  username?: string

  /** Matches users whose email contains this text. */
  @Expose()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  email?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  roleId?: string

  @Expose()
  @IsOptional()
  @IsEnum(Theme)
  theme?: Theme

  @Expose()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  notify?: boolean

  @Expose()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isVerified?: boolean

  @Expose()
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus
}
