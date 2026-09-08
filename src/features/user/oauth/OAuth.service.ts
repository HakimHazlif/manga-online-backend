import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { CreateUserViaOAuthDto } from '../dto/create-user.dto'
import { UserResponseDto } from '../dto/user-response.dto'
import { IUser } from '../user.interface'

export class OAuthService {
  constructor(private readonly userRepository: IBaseRepository<IUser>) {}

  async createUser(
    createUserDto: CreateUserViaOAuthDto
  ): Promise<UserResponseDto> {
    const user = await this.userRepository.createOne({ data: createUserDto })

    return new UserResponseDto(user)
  }
}
