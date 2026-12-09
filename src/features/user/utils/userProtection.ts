import AppError from '../../../utils/error/AppError'
import { IUser } from '../user.interface'

/**
 * The name `restrictTo` and `isAdmin` already compare against. The ADMIN role
 * is completely protected: nobody (not even another ADMIN) can change the
 * status of an ADMIN account or delete it through the users dashboard.
 */
export const ADMIN_ROLE_NAME = 'ADMIN'

export const ADMIN_PROTECTED_MESSAGE =
  'حسابات المشرفين (ADMIN) محمية ولا يمكن تعديلها أو حذفها'

export const SELF_ACTION_MESSAGE =
  'لا يمكنك تنفيذ هذا الإجراء على حسابك الخاص من لوحة المستخدمين'

type ActorRef = Pick<IUser, 'id'>
type TargetRef = Pick<IUser, 'id'> & { role?: { name?: string } | null }

/** Case-insensitive on purpose: a role spelled `Admin` is protected too. */
export const isAdminTarget = (target: TargetRef): boolean =>
  target.role?.name?.toUpperCase() === ADMIN_ROLE_NAME

/**
 * Throws when `actor` may not moderate `target` (change its status or delete
 * it). Applies to every moderation action, whatever permission allowed the
 * route, so the rule cannot be skipped by a more powerful permission.
 */
export function assertCanModerate(actor: ActorRef, target: TargetRef): void {
  if (isAdminTarget(target)) throw new AppError(ADMIN_PROTECTED_MESSAGE, 403)

  if (actor.id === target.id) throw new AppError(SELF_ACTION_MESSAGE, 403)
}
