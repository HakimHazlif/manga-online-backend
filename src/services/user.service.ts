import bcrypt from 'bcrypt'
import AppDataSource from '../config/db'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { Users } from '../entities/users.entity'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { UpdateUserDto } from '../dtos/user/update-user.dto'
import { UserStatus } from '../types/user.types'

export class UserService {
  private userRepository = AppDataSource.getRepository(Users)

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email }
    })

    if (existingUser) {
      throw new Error('المستخدم موجود مسبقا')
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 12)

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword
    })
    const savedUser = await this.userRepository.save(user)

    return new UserResponseDto(savedUser)
  }

  async findUserById(id: number): Promise<UserResponseDto | null> {
    const user = await this.userRepository.findOne({
      where: { id, status: UserStatus.active }
    })

    if (!user) {
      return null
    }

    return new UserResponseDto(user)
  }

  async updateUser(
    user: UserResponseDto,
    updatedUserDto: UpdateUserDto
  ): Promise<UserResponseDto> {
    Object.assign(user, updatedUserDto)
    const updatedUser = await this.userRepository.save(user)
    return new UserResponseDto(updatedUser)
  }
}
