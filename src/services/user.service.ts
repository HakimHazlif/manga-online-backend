import bcrypt from 'bcrypt'
import AppDataSource from '../config/db'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { User } from '../entities/user.entity'
import { UserResponseDto } from '../dtos/user/user-response.dto'

export class UserService {
  private userRepository = AppDataSource.getRepository(User)

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email }
    })
    console.log(existingUser)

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
}
