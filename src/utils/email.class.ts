import nodemailer from 'nodemailer'
import pug from 'pug'
import { htmlToText } from 'html-to-text'
import { UserType } from '../types/user.types'
import { UserResponseDto } from '../dtos/user/user-response.dto'

class Email {
  to: string
  firstName: string
  url: string
  from: string
  constructor(user: UserResponseDto, url: string) {
    this.to = user.email
    this.firstName = user.username.split(' ')[0]
    this.url = url
    this.from = `Online Manga <${process.env.EMAIL_FROM}>`
  }

  newTransport() {
    if (process.env.NODE_ENV === 'production') {
      return nodemailer.createTransport({
        host: process.env.BREVO_HOST,
        port: Number(process.env.BREVO_PORT),
        secure: false,
        auth: {
          user: process.env.BREVO_USERNAME,
          pass: process.env.BREVO_PASSWORD
        }
      })
    }

    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD
      },
      secure: false
    })
  }

  async send(template: string, subject: string) {
    const html = pug.renderFile(`${__dirname}/../view/email/${template}.pug`, {
      firstName: this.firstName,
      url: this.url,
      subject
    })

    const mailOptions = {
      from: this.from,
      to: this.to,
      subject,
      html,
      text: htmlToText(html)
    }

    await this.newTransport().sendMail(mailOptions)
  }

  async sendPasswordReset() {
    await this.send(
      'passwordReset',
      'Your password reset token (valid for only 10 minutes'
    )
  }

  async sendConfirmSignup() {
    await this.send('confirmSignup', 'Please confirm your sign up')
  }
}

export default Email
