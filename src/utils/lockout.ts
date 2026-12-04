import { IUser } from '../features/user/user.interface'

export const LOCKOUT_CONFIG = {
  MAX_ATTEMPTS: 10, // consecutive failures before lockout
  LOCKOUT_MINUTES: 15 // how long the lockout lasts
}

export function isLockedOut(user: IUser): boolean {
  if (!user.lockedUntil) return false
  return new Date() < new Date(user.lockedUntil)
}

export function lockoutMinutesRemaining(user: IUser): number {
  if (!user.lockedUntil) return 0
  return Math.ceil(
    (new Date(user.lockedUntil).getTime() - new Date().getTime()) / 60000
  )
}

export function buildFailedAttemptUpdate(currentAttempts: number): {
  loginAttempts: number
  lockedUntil?: Date
} {
  const attempts = currentAttempts + 1

  if (attempts >= LOCKOUT_CONFIG.MAX_ATTEMPTS) {
    const lockedUntil = new Date()
    lockedUntil.setMinutes(
      lockedUntil.getMinutes() + LOCKOUT_CONFIG.LOCKOUT_MINUTES
    )
    return { loginAttempts: attempts, lockedUntil }
  }

  return { loginAttempts: attempts }
}
