import nodemailer from 'nodemailer'
import { htmlToText } from 'html-to-text'

export class Mail {
  private readonly from = `Online Manga <${process.env.EMAIL_FROM}>`

  private static instance: Mail
  private transporter: nodemailer.Transporter

  private constructor() {
    if (process.env.NODE_ENV === 'production') {
      this.transporter = nodemailer.createTransport({
        host: process.env.BREVO_HOST,
        port: Number(process.env.BREVO_PORT),
        secure: false,
        auth: {
          user: process.env.BREVO_USERNAME,
          pass: process.env.BREVO_PASSWORD
        }
      })
    } else if (process.env.NODE_ENV === 'e2e') {
      // ADDED: no-op transport for e2e tests. jsonTransport accepts the message and resolves immediately — no network call, no real SMTP relay involved at all. This is nodemailer's own built-in mechanism for exactly this case (see their docs on testing transports), not a custom mock. Bonus: e2e tests that trigger signup/password-reset no longer wait on real SMTP round trips either, so this also makes those tests faster and more deterministic, not just side-effect-free.
      this.transporter = nodemailer.createTransport({ jsonTransport: true })
    } else {
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: Number(process.env.EMAIL_PORT),
        auth: {
          user: process.env.EMAIL_USERNAME,
          pass: process.env.EMAIL_PASSWORD
        },
        secure: false
      })
    }
  }

  public static getInstance(): Mail {
    if (!Mail.instance) {
      Mail.instance = new Mail()
    }

    return Mail.instance
  }

  public async send(
    html: string,
    email: string,
    subject: string
  ): Promise<void> {
    const mailOptions = {
      from: this.from,
      to: email,
      subject,
      html,
      text: htmlToText(html)
    }

    await this.transporter.sendMail(mailOptions)
  }
}
