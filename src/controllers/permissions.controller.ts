import { RowDataPacket } from 'mysql2'
import pool from '../database'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'

export const getPermissionByRole = catchAsync(async (req, res, next) => {
  const { role } = req.params // admin, contributer,

  const [rolesRows] = await pool.query<RowDataPacket[]>(`
      SELECT slug, id FROM roles
    `)

  const roles = rolesRows.map((row) => row.slug)
  if (!roles.includes(role))
    return next(
      new AppError(
        `Bad request: role must be one of these values ${roles.join(', ')}`,
        400
      )
    )

  const roleId = rolesRows.find((row) => row.slug === role)?.id ?? 4

  const [permissions] = await pool.query(
    `
      SELECT permission_role.permission_id, permissions.name, permissions.display_name FROM permissions
      JOIN permission_role ON permissions.id = permission_role.permission_id
      WHERE permission_role.role_id = ?
    `,
    [roleId]
  )

  if (!permissions || (Array.isArray(permissions) && permissions.length === 0))
    return next(new AppError(`No permission for ${role} found`, 404))

  res.status(200).json({
    status: 'success',
    data: {
      permissions
    }
  })
})
