import pug from 'pug'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { Email } from './email.class'

export interface SendTemplate {
  template: string
  subject: string
  send(): Promise<void>
}

export class SendPasswordReset implements SendTemplate {
  template = 'passwordReset'
  subject = 'Your password reset token (valid for only 10 minutes)'

  constructor(
    private readonly emailInstance: Email,
    private readonly user: UserResponseDto,
    private readonly url: string
  ) {}

  public async send() {
    const html = pug.renderFile(
      `${__dirname}/../view/email/${this.template}.pug`,
      {
        firstName: this.user.username.split(' ')[0],
        url: this.url,
        subject: this.subject
      }
    )

    await this.emailInstance.send(html, this.user.email, this.subject)
  }
}

export class SendConfirmSignup implements SendTemplate {
  template = 'confirmSignup'
  subject = 'Please confirm your sign up'

  constructor(
    private readonly emailInstance: Email,
    private readonly user: UserResponseDto,
    private readonly url: string
  ) {}

  public async send() {
    const html = pug.renderFile(
      `${__dirname}/../view/email/${this.template}.pug`,
      {
        firstName: this.user.username.split(' ')[0],
        url: this.url,
        subject: this.subject
      }
    )

    await this.emailInstance.send(html, this.user.email, this.subject)
  }
}

export class SendConfirmUpdateEmail implements SendTemplate {
  template = 'confirmUpdateEmail'
  subject = 'Please confirm your email'

  constructor(
    private readonly emailInstance: Email,
    private readonly user: UserResponseDto,
    private readonly url: string
  ) {}

  public async send() {
    const html = pug.renderFile(
      `${__dirname}/../view/email/${this.template}.pug`,
      {
        firstName: this.user.username.split(' ')[0],
        url: this.url,
        subject: this.subject
      }
    )

    await this.emailInstance.send(html, this.user.email, this.subject)
  }
}
