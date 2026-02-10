import {
  IBaseRepository,
  RepositoryConfig
} from '../../../core/ports/BaseRepository'
import { CreateUserViaOAuthDto } from '../dto/create-user.dto'
import { UserResponseDto } from '../dto/user-response.dto'
import { IUser } from '../user.interface'

export class OAuthService {
  constructor(
    private readonly userRepository: IBaseRepository<IUser, RepositoryConfig>
  ) {}

  async createUser(
    createUserDto: CreateUserViaOAuthDto
  ): Promise<UserResponseDto> {
    const user = this.userRepository.create(createUserDto)

    const savedUser = (await this.userRepository.save(user)) as unknown as IUser

    return new UserResponseDto(savedUser)
  }
}
