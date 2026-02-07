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
