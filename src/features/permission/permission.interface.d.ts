export interface IPermission {
  id: number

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
