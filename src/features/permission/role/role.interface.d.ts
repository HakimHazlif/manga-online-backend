export interface IRole {
  id: number

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  permissionRoles: IPermissionRole[]
}
export interface TRole {
  id: string

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  permissionRoles: TPermissionRole[]
}
