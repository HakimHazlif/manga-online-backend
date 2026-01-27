export interface Role {
  id: number

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  permissionRoles: IPermissionRole[]
}
