import { IUser } from '../user.interface'
import { WhereCondition } from '../../../core/ports/RepositoryOptions'
import { transformUserFilter } from './transformUserFilter'

describe('transformUserFilter', () => {
  it('turns q into an OR over username and email, without a q column', () => {
    const where = transformUserFilter({ q: 'a_b%' }, {
      q: 'a_b%'
    } as unknown as WhereCondition<IUser>)

    expect(where).not.toHaveProperty('q')
    expect(where.OR).toHaveLength(2)
    expect(JSON.stringify(where.OR)).toContain('a\\\\_b\\\\%')
  })

  it('leaves exact filters untouched', () => {
    const where = transformUserFilter({}, {
      status: 'banned'
    } as WhereCondition<IUser>)

    expect(where).toEqual({ status: 'banned' })
  })
})
