import { UserStatus } from '../../features/user/enums/UserStatus.enum'
import { IUser } from '../../features/user/user.interface'
import AppError from './AppError'

export function throwInactiveUserError(user: IUser): void {
  if (user && user.status === UserStatus.inactive)
    throw new AppError(
      'نأسف أن حسابك تم حذفه من طرفك. لا تستطيع تسجيل الدخول بنفس اسم المستخدم أو البريد الالكتروني',
      410
    )
  if (user && user.status === UserStatus.banned)
    throw new AppError(
      'نأسف أن حسابك تم حظره لانتهاكك إحدى شروط الاستخدام. لا تستطيع تسجيل الدخول بنفس اسم المستخدم أو البريد الالكتروني',
      403
    )

  return
}

export function throwUnverifiedUserError(user: IUser): void {
  if (user && !user.isVerified) throw new AppError('حسابك غير مفعَّل بعد.', 403)

  return
}
