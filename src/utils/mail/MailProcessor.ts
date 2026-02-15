import pug from 'pug'
import { emailController } from '../../config/instances'
import { UserResponseDto } from '../../features/user/dto/user-response.dto'
import {
  ConfirmSignupTemplate,
  ConfirmUpdateEmailTemplate,
  PasswordResetTemplate,
  TemplateNames
} from './MailTemplate'

export class MailProcessor {
  constructor(
    public readonly user: UserResponseDto,
    private readonly token: string
  ) {}

  public async send(template: string, subject: string, url: string) {
    const html = pug.renderFile(
      `${__dirname}/../../view/email/${template}.pug`,
      {
        firstName: this.user.username.split(' ')[0],
        url: url.replace('TOKEN', this.token),
        subject: subject
      }
    )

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
