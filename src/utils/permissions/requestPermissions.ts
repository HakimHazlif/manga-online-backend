import HttpRequest from '../../common/interfaces/HttpRequest'

/** `restrictTo` lets ADMIN through without filling `req.permissions`. */
export const isAdmin = (req: HttpRequest): boolean =>
  req.user?.role?.name === 'ADMIN'

/**
 * Whether the user may act with `name`. `req.permissions` holds only the
 * permissions the route's `restrictTo` asked for, so `name` must be one of them.
 */
export const canAct = (req: HttpRequest, name: string): boolean =>
  isAdmin(req) ||
  (req.permissions ?? []).some((permission) => permission.name === name)
