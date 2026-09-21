import { Expose } from 'class-transformer'
import { IsDateString, IsNumber, IsString } from 'class-validator'

export class UpdateAuthDto {
  @Expose()
  @IsString()
  email?: string

  @Expose()
  @IsNumber()
  isVerified?: boolean

  @Expose()
  @IsString()
  refreshToken?: string | null

  @IsString()
  refreshTokenFamily?: string | null

  @IsDateString()
  refreshTokenIssuedAt?: Date | null

  @IsString()
  verificationToken?: string | null

  pendingEmail?: string | null

  emailChangeToken?: string | null

  @Expose()
  @IsString()
  passwordResetToken?: string | null

  @Expose()
  @IsDateString()
  passwordResetExpires?: Date | null

  @Expose()
  @IsDateString()
  passwordChangedAt?: Date | null

  @Expose()
  @IsDateString()
  updatedAt?: Date

  @Expose()
  @IsDateString()
  lastLogin?: Date

  @IsDateString()
  lockedUntil?: Date | null

  @IsNumber()
  loginAttempts?: number
}
