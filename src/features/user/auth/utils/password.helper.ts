import AppError from '../../../../utils/error/AppError'

export function isPasswordChangedAfterToken(
  user: { passwordChangedAt?: Date | null },
  tokenIssuedAt?: number
): boolean {
  if (!user.passwordChangedAt || !tokenIssuedAt) return false

  const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000)
  return tokenIssuedAt < changedAtSeconds
}

export function throwIfPasswordChangedAfterToken(
  user: { passwordChangedAt?: Date | null },
  tokenIssuedAt?: number
): void {
  if (isPasswordChangedAfterToken(user, tokenIssuedAt)) {
    throw new AppError(
      'تم تغيير كلمة المرور مؤخرا. يرجى تسجيل الدخول مرة أخرى',
      401
    )
  }
}
