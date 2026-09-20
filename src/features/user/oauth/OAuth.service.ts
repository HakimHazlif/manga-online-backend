import { IBaseRepository } from '../../../core/ports/BaseRepository'
import AppError from '../../../utils/error/AppError'
import { CreateUserViaOAuthDto } from '../dto/create-user.dto'
import { UserResponseDto } from '../dto/user-response.dto'
import { IUser } from '../user.interface'

export class OAuthService {
  constructor(private readonly userRepository: IBaseRepository<IUser>) {}

  async createUser(
    createUserDto: CreateUserViaOAuthDto
  ): Promise<UserResponseDto> {
    const created = await this.userRepository.createOne({ data: createUserDto })
    const user = await this.userRepository.findOne({
      where: { id: created.id },
      relations: { role: true }
    })

    if (!user) throw new AppError('فشل إنشاء حساب. يرجى المحاولة لاحقا', 400)

    return new UserResponseDto(user)
  }
}
