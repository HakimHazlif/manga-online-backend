import { ResultSetHeader, RowDataPacket } from 'mysql2'
import pool from '../database'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError.class'

export const validRoleParam = catchAsync(async (req, res, next) => {
  const { role } = req.params

  const [rolesRows] = await pool.query<RowDataPacket[]>(`
      SELECT slug, id FROM roles
    `)

  const roles = rolesRows.map((row) => row.slug)
  if (!roles.includes(role))
    return next(
      new AppError(
        `Bad request: role must be one of these values (${roles.join(', ')})`,
        400
      )
    )

  const roleId = rolesRows.find((row) => row.slug === role)?.id ?? 4

  res.locals.roleId = roleId
  next()
})

export const getPermissionsByRole = catchAsync(async (req, res, next) => {
  const { roleId } = res.locals
  const { role } = req.params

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

export const addPermissionToRole = catchAsync(async (req, res, next) => {
  const { roleId } = res.locals
  const { role } = req.params
  const { permissionId, permission } = req.body

  const [rows] = await pool.query<ResultSetHeader>(
    `
      INSERT INTO permission_role (permission_id, role_id)
      VALUES (?, ?)
    `,
    [permissionId, roleId]
  )

  if (!rows.insertId)
    return next(
      new AppError(`Adding ${permission} permission to ${role} has failed`, 400)
    )

  res.status(201).json({
    status: 'success',
    new_id: rows.insertId,
    message: `${permission} has added successfully to ${role}`
  })
})

export const deletePermissionFromRole = catchAsync(async (req, res, next) => {
  const { roleId } = res.locals
  const { role } = req.params
  const { permissionId, permission } = req.body

  const [rows] = await pool.query<ResultSetHeader>(
    `
      DELETE FROM permission_role
      WHERE permission_id = ? AND role_id = ?
    `,
    [permissionId, roleId]
  )

  if (rows.affectedRows === 0)
    return next(
      new AppError(
        `Deleting '${permission}' permission from ${role} has failed`,
        400
      )
    )

  res.status(201).json({
    status: 'success',
    new_id: rows.insertId,
    message: `'${permission}' permission has deleted successfully from ${role}`
  })
})
