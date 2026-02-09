import pug from 'pug'
import { UserResponseDto } from '../../features/user/dto/user-response.dto'
import { emailController } from '../../config/instances'

export enum TemplateNames {
  passwordReset = 'passwordReset',
  confirmSignup = 'confirmSignup',
  confirmUpdateEmail = 'confirmUpdateEmail'
}

export interface MailTemplate {
  send(user: UserResponseDto, currentEmail?: string): Promise<void>
}

export class MailProcessor {
  constructor(
    public readonly user: UserResponseDto,
    private readonly token: string
  ) {}

  public async send(template: string, subject: string, url: string) {
    const html = pug.renderFile(`${__dirname}/../view/email/${template}.pug`, {
      firstName: this.user.username.split(' ')[0],
      url: url.replace('TOKEN', this.token),
      subject: subject
    })

    await emailController.send(html, this.user.email, subject)
  }

  async sendMail(template: TemplateNames, currentEmail?: string) {
    const mailProcessor = new MailProcessor(this.user, this.token)

    switch (template) {
      case TemplateNames.passwordReset:
        await new PasswordResetTemplate(mailProcessor).send(this.user)
        break
      case TemplateNames.confirmSignup:
        await new ConfirmSignupTemplate(mailProcessor).send(this.user)
        break
      case TemplateNames.confirmUpdateEmail:
        await new ConfirmUpdateEmailTemplate(mailProcessor).send(
          this.user,
          currentEmail as string
        )
        break
    }
  }
}

export class PasswordResetTemplate implements MailTemplate {
  private readonly template = 'passwordReset'
  private readonly subject =
    'Your password reset token (valid for only 10 minutes)'
  private url = 'http://localhost:3000/password-reset/TOKEN'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(user: UserResponseDto): Promise<void> {
    this.url = `${this.url}?email=${user.email}`
    await this.messageProccesor.send(this.template, this.subject, this.url)
  }
}

export class ConfirmSignupTemplate implements MailTemplate {
  private readonly template = 'confirmSignup'
  private readonly subject = 'Please confirm your account'
  private url = 'http://localhost:3000/email-verification/confirm-signup/TOKEN'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(user: UserResponseDto): Promise<void> {
    this.url = `${this.url}?email=${user.email}`
    await this.messageProccesor.send(this.template, this.subject, this.url)
  }
}

export class ConfirmUpdateEmailTemplate implements MailTemplate {
  private readonly template = 'confirmUpdateEmail'
  private readonly subject = 'Please confirm your new email'
  private url =
    'http://localhost:3000/email-verification/confirm-update-email/TOKEN'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(
    user: UserResponseDto,
    currentEmail: string
  ): Promise<void> {
    this.url = `${this.url}?email=${user.email}&currentEmail=${currentEmail}`
    await this.messageProccesor.send(this.template, this.subject, this.url)
  }
}
