import { UserService } from './user.service'
import { UserStatus } from './enums/UserStatus.enum'
import { IUser } from './user.interface'
import { ADMIN_PROTECTED_MESSAGE } from './utils/userProtection'

const target = (over: Partial<IUser> = {}): IUser =>
  ({
    id: 'target',
    username: 'target',
    avatar: null,
    roleId: 'role-user',
    status: UserStatus.active,
    role: { id: 'role-user', name: 'USER' },
    ...over
  }) as IUser

describe('UserService moderation', () => {
  const actor = { id: 'actor' }
  let repository: {
    findOne: jest.Mock
    update: jest.Mock
    delete: jest.Mock
  }
  let service: UserService

  beforeEach(() => {
    repository = {
      findOne: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue({ affected: 1 })
    }
    service = new UserService(repository as any, {} as any)
    jest.spyOn(console, 'info').mockImplementation(() => undefined)
  })

  afterEach(() => jest.restoreAllMocks())

  describe('changeStatus', () => {
    it('updates a regular user, pinned to the role it checked', async () => {
      repository.findOne.mockResolvedValue(target())

      await service.changeStatus(actor, 'target', UserStatus.banned)

      expect(repository.update).toHaveBeenCalledWith({
        where: { id: 'target', roleId: 'role-user' },
        data: expect.objectContaining({
          status: UserStatus.banned,
          refreshToken: null
        })
      })
    })

    it('does not clear the session when reactivating', async () => {
      repository.findOne.mockResolvedValue(
        target({ status: UserStatus.banned })
      )

      await service.changeStatus(actor, 'target', UserStatus.active)

      expect(repository.update.mock.calls[0][0].data).toEqual({
        status: UserStatus.active
      })
    })

    it('never writes for an ADMIN target', async () => {
      repository.findOne.mockResolvedValue(
        target({ role: { id: 'r', name: 'ADMIN' } as IUser['role'] })
      )

      await expect(
        service.changeStatus(actor, 'target', UserStatus.banned)
      ).rejects.toMatchObject({
        statusCode: 403,
        message: ADMIN_PROTECTED_MESSAGE
      })
      expect(repository.update).not.toHaveBeenCalled()
    })

    it('refuses to change the actor own status', async () => {
      repository.findOne.mockResolvedValue(target({ id: 'actor' }))

      await expect(
        service.changeStatus(actor, 'actor', UserStatus.banned)
      ).rejects.toMatchObject({ statusCode: 403 })
      expect(repository.update).not.toHaveBeenCalled()
    })

    it('answers 404 when the user does not exist', async () => {
      repository.findOne.mockResolvedValue(null)

      await expect(
        service.changeStatus(actor, 'missing', UserStatus.banned)
      ).rejects.toMatchObject({ statusCode: 404 })
    })

    it('answers 409 when the role changed during the operation', async () => {
      repository.findOne.mockResolvedValue(target())
      repository.update.mockResolvedValue([])

      await expect(
        service.changeStatus(actor, 'target', UserStatus.banned)
      ).rejects.toMatchObject({ statusCode: 409 })
    })
  })

  describe('deleteCompletely', () => {
    it('deletes a regular user', async () => {
      repository.findOne.mockResolvedValue(target())

      await service.deleteCompletely(actor, 'target')

      expect(repository.delete).toHaveBeenCalledWith({
        id: 'target',
        roleId: 'role-user'
      })
    })

    it('never deletes an ADMIN target', async () => {
      repository.findOne.mockResolvedValue(
        target({ role: { id: 'r', name: 'ADMIN' } as IUser['role'] })
      )

      await expect(
        service.deleteCompletely(actor, 'target')
      ).rejects.toMatchObject({ statusCode: 403 })
      expect(repository.delete).not.toHaveBeenCalled()
    })

    it('refuses to delete the actor own account', async () => {
      repository.findOne.mockResolvedValue(target({ id: 'actor' }))

      await expect(
        service.deleteCompletely(actor, 'actor')
      ).rejects.toMatchObject({ statusCode: 403 })
      expect(repository.delete).not.toHaveBeenCalled()
    })

    it('answers 409 when nothing matched any more', async () => {
      repository.findOne.mockResolvedValue(target())
      repository.delete.mockResolvedValue({ affected: 0 })

      await expect(
        service.deleteCompletely(actor, 'target')
      ).rejects.toMatchObject({ statusCode: 409 })
    })
  })
})
