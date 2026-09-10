export interface IPermissionRole {
  id: string

  permissionId: string

  roleId: string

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
