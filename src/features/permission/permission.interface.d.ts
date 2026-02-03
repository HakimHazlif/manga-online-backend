export interface IPermission {
  id: number

  name: string

  displayName: string

  createdAt: Date

  updatedAt: Date

  permissionRoles: IPermissionRole[]
}
