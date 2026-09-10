import { IUser } from '../../user/user.interface'

export interface IRole {
  id: string

  name: string

  slug: string

  createdAt: Date

  updatedAt: Date

  permissionRoles: IPermissionRole[]

  users: IUser[]
}
