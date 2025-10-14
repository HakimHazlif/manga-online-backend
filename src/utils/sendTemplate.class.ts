import pug from 'pug'
import { UserResponseDto } from '../dtos/user/user-response.dto'
import { emailController } from '../config/instances'
import { Token } from './token.class'

export enum TemplateNames {
  passwordReset = 'passwordReset',
  confirmSignup = 'confirmSignup',
  confirmUpdateEmail = 'confirmUpdateEmail'
}

export interface MailTemplate {
  send(): Promise<void>
}

export class MailProcessor {
  constructor(
    public readonly user: UserResponseDto,
    private readonly token: Token
  ) {}

  public async send(template: string, subject: string, url: string) {
    let token: string

    switch (template) {
      case 'passwordReset':
        token = (await this.token.generatePasswordResetToken()).resetToken
      default:
        token = this.token.signToken(this.user, false)
    }

    const html = pug.renderFile(`${__dirname}/../view/email/${template}.pug`, {
      firstName: this.user.username.split(' ')[0],
      url: url.replace('TOKEN', token),
      subject: subject
    })

    await emailController.send(html, this.user.email, subject)
  }

  async sendMail(template: TemplateNames) {
    const mailProcessor = new MailProcessor(this.user, this.token)

    switch (template) {
      case TemplateNames.passwordReset:
        await new PasswordResetTemplate(mailProcessor).send()
        break
      case TemplateNames.confirmSignup:
        await new ConfirmSignupTemplate(mailProcessor).send()
        break
      case TemplateNames.confirmUpdateEmail:
        await new ConfirmUpdateEmailTemplate(mailProcessor).send()
        break
    }
  }
}

export class PasswordResetTemplate implements MailTemplate {
  private readonly template = 'passwordReset'
  private readonly subject =
    'Your password reset token (valid for only 10 minutes)'
  private readonly url =
    'http://localhost:3000/email-verification/resetPassword/TOKEN'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(): Promise<void> {
    await this.messageProccesor.send(this.template, this.subject, this.url)
  }
}

export class ConfirmSignupTemplate implements MailTemplate {
  private readonly template = 'confirmSignup'
  private readonly subject = 'Please confirm your account'
  private readonly url =
    'http://localhost:3000/email-verification/TOKEN?process=confirm-signup'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(): Promise<void> {
    await this.messageProccesor.send(this.template, this.subject, this.url)
  }
}

export class ConfirmUpdateEmailTemplate implements MailTemplate {
  private readonly template = 'confirmUpdateEmail'
  private readonly subject = 'Please confirm your new email'
  private readonly url =
    'http://localhost:3000/email-verification/TOKEN?process=confirm-update-email'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(): Promise<void> {
    await this.messageProccesor.send(this.template, this.subject, this.url)
  }
}
