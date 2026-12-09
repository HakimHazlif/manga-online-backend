import { Op } from '../../../core/constants/Operators'
import { WhereCondition } from '../../../core/ports/RepositoryOptions'
import { escapeLike } from '../../../utils/escapeLike'
import { FindUserParams } from '../dto/find-user.params'
import { IUser } from '../user.interface'

/**
 * `username`, `email` and `q` are "contains" searches (`q` looks in both);
 * the rest match exactly.
 */
export function transformUserFilter(
  params: FindUserParams,
  where: WhereCondition<IUser>
): WhereCondition<IUser> {
  if (params.username)
    where.username = Op.ilike(`%${escapeLike(params.username)}%`)

  if (params.email) where.email = Op.ilike(`%${escapeLike(params.email)}%`)

  // `q` is not a column: it must never reach the repository
  delete (where as Record<string, unknown>).q

  if (params.q) {
    const pattern = Op.ilike(`%${escapeLike(params.q)}%`)
    where.OR = [{ username: pattern }, { email: pattern }]
  }

  return where
}
