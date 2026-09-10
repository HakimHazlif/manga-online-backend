export interface IPermission {
  id: string

  name: string

  displayName: string

  createdAt: Date

  updatedAt: Date

  permissionRoles: IPermissionRole[]
}

export interface TPermission {
  id: string

  name: string

  displayName: string

  createdAt: Date

  updatedAt: Date

  permissionRoles: TPermissionRole[]
}
