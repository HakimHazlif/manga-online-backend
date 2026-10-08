import { UserResponseDto } from '../../features/user/dto/user-response.dto'
import { buildMailUrl } from './buildMailUrl'
import { MailProcessor } from './MailProcessor'

export enum TemplateNames {
  passwordReset = 'passwordReset',
  confirmSignup = 'confirmSignup',
  confirmUpdateEmail = 'confirmUpdateEmail'
}

export interface MailTemplate {
  send(user: UserResponseDto, currentEmail?: string): Promise<void>
}

export class PasswordResetTemplate implements MailTemplate {
  private readonly template = 'passwordReset'
  private readonly subject =
    'Your password reset token (valid for only 10 minutes)'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(user: UserResponseDto): Promise<void> {
    const url = buildMailUrl('password-reset/TOKEN', { email: user.email })
    await this.messageProccesor.send(this.template, this.subject, url)
  }
}

export class ConfirmSignupTemplate implements MailTemplate {
  private readonly template = 'confirmSignup'
  private readonly subject = 'Please confirm your account'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(user: UserResponseDto): Promise<void> {
    const url = buildMailUrl('email-verification/confirm-signup/TOKEN', {
      email: user.email
    })

    await this.messageProccesor.send(this.template, this.subject, url)
  }
}

export class ConfirmUpdateEmailTemplate implements MailTemplate {
  private readonly template = 'confirmUpdateEmail'
  private readonly subject = 'Please confirm your new email'

  constructor(private readonly messageProccesor: MailProcessor) {}

  public async send(user: UserResponseDto): Promise<void> {
    const url = buildMailUrl('email-verification/confirm-update-email/TOKEN', {
      email: user.pendingEmail,
      currentEmail: user.email
    })

    await this.messageProccesor.send(this.template, this.subject, url)
  }
}
