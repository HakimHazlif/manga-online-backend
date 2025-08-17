import bcrypt from 'bcrypt'
import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import 'dotenv/config'
import AppDataSource from '../config/db'
import { CreateUserDto } from '../dtos/user/create-user.dto'
import { Users } from '../entities/users.entity'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { UpdateUserDto } from '../dtos/user/update-user.dto'
import { UserStatus } from '../types/user.types'
import AppError from '../utils/appError'
import { FindOptionsWhere, MoreThan } from 'typeorm'

export class UserService {
  private userRepository = AppDataSource.getRepository(Users)

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: createUserDto.email },
        { username: createUserDto.username }
      ]
    })

    // I was using MySql unique index for this handling, but now the TypeORM only returns table.IDX_444..., even when I tried to use custom index by decoration, so I had to create this method here
    if (existingUser) {
      if (createUserDto.username === existingUser.username) {
        throw new AppError(
          'اسم المستخدم مستعمل بالفعل. يرجى استعمال اسم آخر',
          400
        )
      } else
        throw new AppError(
          'البريد الالكتروني مستعمل بالفعل. يرجى استعمال بريد الكتروني آخر',
          400
        )
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 12)

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword
    })
    const savedUser = await this.userRepository.save(user)

    return new UserResponseDto(savedUser)
  }

  async validateLogin(
    email: string,
    password: string
  ): Promise<UserResponseDto | null> {
    const where: FindOptionsWhere<Users>[] = [
      { email, status: UserStatus.active, isVerified: true },
      { username: email, status: UserStatus.active, isVerified: true }
      // user can input their email or username only in one field called email by defaul
    ]

    const user = await this.findUserOrFail(where)

    if (
      !user.password ||
      (user.password && !this.correctPassword(password, user.password))
    )
      return null

    return this.updateUser(user, { lastLogin: new Date(Date.now()) })
  }

  async findUserById({
    id,
    isSignup = false,
    addPassword = false
  }: {
    id: number
    isSignup?: boolean
    addPassword?: boolean
  }): Promise<UserResponseDto | null> {
    const where: { id: number; status: UserStatus; isVerified?: boolean } = {
      id,
      status: UserStatus.active
    }
    if (!isSignup) where.isVerified = true

    const user = await this.userRepository.findOne({
      where
    })

    if (!user) {
      return null
    }

    return new UserResponseDto(user, addPassword)
  }

  async findUserByEmailOrUsername(
    emailOrUsername: string
  ): Promise<UserResponseDto> {
    const where: FindOptionsWhere<Users>[] = [
      { email: emailOrUsername, status: UserStatus.active, isVerified: true },
      { username: emailOrUsername, status: UserStatus.active, isVerified: true }
      // user can input their email or username only in one field called email by defaul
    ]

    const user = await this.findUserOrFail(where)
    return new UserResponseDto(user)
  }

  async updatePassword(
    user: UserResponseDto,
    newPassword: string
  ): Promise<UserResponseDto> {
    const hashedPassword = await bcrypt.hash(newPassword, 12)

    Object.assign(user, {
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpires: null,
      passwordChangedAt: new Date(Date.now() - 1000)
    })
    const updatedUser = await this.userRepository.save(user)
    return new UserResponseDto(updatedUser)
  }

  async findUserByResetToken(token: string): Promise<UserResponseDto | null> {
    const where = {
      passwordResetToken: token,
      passwordResetExpires: MoreThan(new Date(Date.now() - 1000)),
      status: UserStatus.active,
      isVerified: true
    }

    const user = await this.userRepository.findOne({ where })

    if (!user) return null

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

  correctPassword(
    password: string,
    candidatePassword: string
  ): Promise<boolean> {
    return bcrypt.compare(password, candidatePassword)
  }

  async createPasswordResetToken(user: UserResponseDto) {
    const resetToken = crypto.randomBytes(32).toString('hex')

    const hashedResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex')

    const passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000)

    Object.assign(user, {
      passwordResetToken: hashedResetToken,
      passwordResetExpires
    })

    await this.userRepository.save(user)
    return resetToken
  }

  private async findUserOrFail(
    where: FindOptionsWhere<Users> | FindOptionsWhere<Users>[]
  ): Promise<Users> {
    const user = await this.userRepository.findOne({
      where
    })

    if (!user)
      throw new AppError(
        'لا يوجد حساب مسجل بهذا الاسم أو بالبريد الالكتروني',
        404
      )

    return user
  }

  signToken(user: UserResponseDto, isRefresh: boolean) {
    const secret = isRefresh
      ? (process.env.JWT_REFRESH_SECRET as string)
      : (process.env.JWT_ACCESS_SECRET as string)

    const expiresIn = isRefresh
      ? parseInt(process.env.JWT_REFRESH_EXPIRATION || '90', 10)
      : parseInt(process.env.JWT_ACCESS_EXPIRATION || '15', 10)

    const unit = isRefresh ? 'd' : 'm'

    return jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      secret,
      {
        expiresIn: `${expiresIn}${unit}`
      }
    )
  }

  verifyToken = (token: string): Promise<any> => {
    return new Promise((resolve, rejects) => {
      jwt.verify(
        token,
        process.env.JWT_REFRESH_SECRET as string,
        (err, decode) => {
          if (err) return rejects(err)
          resolve(decode)
        }
      )
    })
  }
}
