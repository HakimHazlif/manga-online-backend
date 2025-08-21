import * as bcrypt from 'bcrypt'

export class Password {
  private readonly saltRounds = 10

  async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, this.saltRounds)
  }

  async correctPassword(
    password: string,
    candidatePassword: string
  ): Promise<boolean> {
    return await bcrypt.compare(password, candidatePassword)
  }
}
