export interface IPermissionRole {
  id: number

  permissionId: number

  roleId: number

  permission: IPermissions

  role: IRoles
}
export interface TPermissionRole {
  id: string

  permissionId: string

  roleId: string

  permission: TPermissions

  role: TRoles
}
