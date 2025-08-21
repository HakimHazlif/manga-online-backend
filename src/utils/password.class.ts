import bcrypt from 'bcrypt'

export class Password {
  async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 12)
  }

  correctPassword(
    password: string,
    candidatePassword: string
  ): Promise<boolean> {
    return bcrypt.compare(password, candidatePassword)
  }
}
