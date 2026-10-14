# Mail System

## Table of Contents

- [Overview](#overview)
- [How a Mail Is Sent](#how-a-mail-is-sent)
- [Components](#components)
- [The Mail Queue](#the-mail-queue)
  - [Job Data](#job-data)
  - [Queue Options](#queue-options)
  - [Retries and Rollback](#retries-and-rollback)
- [The Mail Worker](#the-mail-worker)
  - [Starting and Stopping](#starting-and-stopping)
- [Templates](#templates)
  - [Available Templates](#available-templates)
  - [Pug Variables](#pug-variables)
- [Sending: `MailProcessor` and `Mail`](#sending-mailprocessor-and-mail)
- [Mail Transports per Environment](#mail-transports-per-environment)
- [Adding a New Mail Template](#adding-a-new-mail-template)
- [Mail in End-to-End Tests](#mail-in-end-to-end-tests)
- [Troubleshooting](#troubleshooting)
- [Summary](#summary)

## Overview

The application sends e-mails for account confirmation, password reset and e-mail change. Sending is **asynchronous**: a request handler never talks to an SMTP server. It adds a job to a **mail queue** (BullMQ on Redis) and answers the client immediately; a **worker** takes the job, renders a Pug template and sends the message.

This keeps requests fast, survives SMTP outages (jobs are retried), and lets the end-to-end tests read the tokens straight from the queue.

## How a Mail Is Sent

```mermaid
sequenceDiagram
    participant H as Request handler
    participant Q as mailQueue (BullMQ, Redis)
    participant W as mailWorker
    participant P as MailProcessor
    participant T as Template class
    participant M as Mail (nodemailer)

    H->>Q: add a job (MailJobData)
    Note over H: the handler responds without waiting for the mail
    Q->>W: deliver the job
    W->>P: new MailProcessor(user, token).sendMail(template)
    P->>T: new XTemplate(processor).send(user)
    T->>P: send(template, subject, url)
    P->>P: render the Pug file, put the token in the url
    P->>M: send(html, email, subject)
    M->>M: nodemailer sendMail
```

## Components

| Part            | File                              | Responsibility                                                                                                                                                                |
| --------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Mail`          | `src/utils/mail/Mail.ts`          | Singleton that wraps the nodemailer transporter; `send(html, email, subject)`                                                                                                 |
| `MailProcessor` | `src/utils/mail/MailProcessor.ts` | Renders the Pug template and sends the result; `sendMail(template)` chooses the template class                                                                                |
| Templates       | `src/utils/mail/MailTemplate.ts`  | The `TemplateNames` enum, the `MailTemplate` interface and one class per mail                                                                                                 |
| Link builder    | `src/utils/mail/buildMailUrl.ts`  | Builds the link of a mail from `CLIENT_URL` and URL-encodes the query string                                                                                                  |
| Queue           | `src/queue/mail.queue.ts`         | The `mailQueue`, the job data type and the retry options                                                                                                                      |
| Worker          | `src/queue/mail.worker.ts`        | The `mailWorker`, which processes the jobs                                                                                                                                    |
| Failure handler | `callFailedEvent`                 | Rolls a user's token back when a job fails for good; attached in `app.ts` with `mailWorker.on('failed', callFailedEvent)` (see [Retries and Rollback](#retries-and-rollback)) |
| Pug files       | `src/view/email/`                 | The HTML of every mail (`baseEmail.pug` is the layout)                                                                                                                        |

## The Mail Queue

### Job Data

Everything the worker needs travels inside the job, so the worker does not query the database:

| Field            | Type                       | Meaning                                                                                                                                                                         |
| ---------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `username`       | `string`                   | Used for the greeting (`firstName` is the first word)                                                                                                                           |
| `email`          | `string`                   | The user's current e-mail address                                                                                                                                               |
| `pendingEmail`   | `string \| null`, optional | The new address, for the e-mail change flow                                                                                                                                     |
| `token`          | `string`                   | The raw token that is put into the link of the mail                                                                                                                             |
| `template`       | `TemplateNames`            | Which mail to send: `passwordReset`, `confirmSignup` or `confirmUpdateEmail`                                                                                                    |
| `userId`         | `string`                   | The user to roll back if the job fails permanently                                                                                                                              |
| `resetOnFailure` | `Partial<IUser>`           | The exact partial update the worker writes back on a permanent failure, for example `{ passwordResetToken: null, passwordResetExpires: null }` or `{ verificationToken: null }` |

### Queue Options

| Option             | Value                                        | Effect                                             |
| ------------------ | -------------------------------------------- | -------------------------------------------------- |
| Queue name         | `mail` (`MAIL_QUEUE_NAME`)                   |                                                    |
| Connection         | `RedisManager.getInstance().getConnection()` | The shared Redis connection                        |
| `attempts`         | `3`                                          | A job is tried up to three times                   |
| `backoff`          | exponential, starting at 5 seconds           | The wait before a retry grows: 5 s, then 10 s, ... |
| `removeOnComplete` | older than 24 hours                          | Completed jobs are kept for a day, then removed    |
| `removeOnFail`     | older than 7 days                            | Failed jobs are kept for a week for inspection     |

### Retries and Rollback

When sending fails, BullMQ retries the job according to the options above. `app.ts` registers `mailWorker.on('failed', callFailedEvent)`. The event fires after **every** failed attempt, and `callFailedEvent(job, err)` does nothing more than log it until the **final** attempt. Then it applies `job.data.resetOnFailure` to the user identified by `job.data.userId`, so the user is not left with a token whose mail never arrived (for example a pending password-reset token).

The handler applies `resetOnFailure` **blindly**: it does not need to know which flow the job belongs to, only what to write back. The handler that creates the job decides that value.

## The Mail Worker

`mail.worker.ts` creates the `mailWorker` when the module is imported:

| Setting        | Value                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| Queue          | `mail`                                                                                                              |
| Concurrency    | `5` jobs at the same time; tune it to the send-rate limit of the SMTP provider (Brevo)                              |
| Job processing | Builds a user from `username`, `email` and `pendingEmail`, then `new MailProcessor(user, token).sendMail(template)` |

### Starting and Stopping

The worker has no script of its own: it runs **inside the API process**.

| File        | What it does with the worker                                                                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app.ts`    | Imports `mailWorker` (importing `mail.worker.ts` creates it) and attaches its listeners: `completed` logs `Mail job <id> completed (<template>)`, and `failed` runs `callFailedEvent` |
| `server.ts` | Imports `mailWorker` to close it during the graceful shutdown                                                                                                                         |

So `npm run dev`, `npm start` and the other start scripts start the API and the worker together. If several instances of the application run, each one has a worker and BullMQ shares the jobs between them.

**Graceful shutdown.** `server.ts` runs the same sequence on `SIGTERM`, `SIGINT`, an uncaught exception and an unhandled rejection:

1. close Socket.IO;
2. stop the HTTP server (in-flight requests finish);
3. `mailWorker.close()`: stop taking new jobs and finish the ones in progress, **before** the database goes away, because the rollback-on-failure path needs it;
4. disconnect Prisma;
5. close Redis;
6. exit with code `0` after `SIGTERM` or `SIGINT`, and with code `1` after an uncaught exception or an unhandled rejection. If the shutdown fails or takes longer than 10 seconds, the process also exits with code 1.

Shutting down on an unhandled rejection is deliberate: since Node 15 that error crashes the process by default, and the handler only makes the crash graceful.

## Templates

### Available Templates

Every mail is a class that implements `MailTemplate`. The classes hold the Pug file name, the subject and the link of the mail:

| `TemplateNames`      | Class                        | Pug file                 | Subject                                                                                  | Link in the mail                                                                                       |
| -------------------- | ---------------------------- | ------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `passwordReset`      | `PasswordResetTemplate`      | `passwordReset.pug`      | Your password reset link, with its validity (taken from `JWT_RESET_PASSWORD_EXPIRATION`) | `<CLIENT_URL>/password-reset/TOKEN?email=<email>`                                                      |
| `confirmSignup`      | `ConfirmSignupTemplate`      | `confirmSignup.pug`      | Please confirm your account                                                              | `<CLIENT_URL>/email-verification/confirm-signup/TOKEN?email=<email>`                                   |
| `confirmUpdateEmail` | `ConfirmUpdateEmailTemplate` | `confirmUpdateEmail.pug` | Please confirm your new email                                                            | `<CLIENT_URL>/email-verification/confirm-update-email/TOKEN?email=<pendingEmail>&currentEmail=<email>` |

`TOKEN` is a placeholder: `MailProcessor` replaces it with the real token from the job. The links are built by `buildMailUrl` (see below), so they start with the front-end address in `CLIENT_URL`.

```ts
export class ConfirmSignupTemplate implements MailTemplate {
  private readonly template = 'confirmSignup'
  private readonly subject = 'Please confirm your account'

  constructor(private readonly mailProcessor: MailProcessor) {}

  public async send(user: UserResponseDto): Promise<void> {
    const url = buildMailUrl('email-verification/confirm-signup/TOKEN', {
      email: user.email
    })

    await this.mailProcessor.send(this.template, this.subject, url)
  }
}
```

### Building the Links

`buildMailUrl(path, query)` creates the link of a mail. It starts from the `CLIENT_URL` environment variable (the address of the front end), appends the path and encodes the query string, so an address such as `a+b@example.com` arrives intact:

```ts
export function buildMailUrl(
  path: string, // no leading slash, e.g. 'password-reset/TOKEN'
  query: Record<string, string | null | undefined> = {}
): string {
  const base = process.env.CLIENT_URL

  if (!base) throw new Error('CLIENT_URL is not set')

  const url = new URL(path, base.endsWith('/') ? base : `${base}/`)

  for (const [key, value] of Object.entries(query)) {
    if (value) url.searchParams.set(key, value)
  }

  return url.toString()
}
```

- The `TOKEN` placeholder stays in the path; `MailProcessor` replaces it later.
- Empty values are left out of the query string.
- When `CLIENT_URL` is missing the function throws, so the job fails instead of sending a broken link. Set `CLIENT_URL` in `.env` and in `.env.e2e`.

### Pug Variables

Every Pug file in `src/view/email/` extends `baseEmail` and receives three variables:

| Variable    | Value                                         |
| ----------- | --------------------------------------------- |
| `firstName` | The first word of the user's `username`       |
| `url`       | The link of the mail, with the token inserted |
| `subject`   | The subject of the mail                       |

```pug
extends baseEmail

block content
  p مرحبا #{firstName},
  p ضع عنوانا فرعيا:
  table.btn.btn-primary(role='presentation', border='0', cellpadding='0', cellspacing='0')
    tbody
      tr
        td(align='right')
          table(role='presentation', border='0', cellpadding='0', cellspacing='0')
            tbody
              tr
                td
                  a(href=`${url}`, target='_blank') ضع هنا صيغة مناسبة للإجراء
  p توصية بتجاهل الرسالة إن لم تكن من المستخدم نفسه
```

## Sending: `MailProcessor` and `Mail`

`MailProcessor.send(template, subject, url)` does the rendering:

1. renders `src/view/email/<template>.pug` with `firstName`, `url` (the placeholder `TOKEN` replaced by the token) and `subject`;
2. passes the HTML, the recipient (`user.email`) and the subject to `Mail.send`.

`MailProcessor.sendMail(template)` is the entry point used by the worker: a `switch` on `TemplateNames` creates the matching template class and calls its `send`.

`Mail.send(html, email, subject)` sends the message with nodemailer. The sender is `Online Manga <EMAIL_FROM>`, and a plain-text version is generated from the HTML with `html-to-text`.

## Mail Transports per Environment

`Mail` is a singleton; it chooses its nodemailer transport once, from `NODE_ENV`:

| `NODE_ENV`                  | Transport                                                          | Variables                                                      |
| --------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------- |
| `production`                | SMTP through Brevo                                                 | `BREVO_HOST`, `BREVO_PORT`, `BREVO_USERNAME`, `BREVO_PASSWORD` |
| `e2e`                       | `jsonTransport`: accepts the message and resolves, no network call | none                                                           |
| anything else (development) | SMTP provider of your choice                                       | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USERNAME`, `EMAIL_PASSWORD` |

`EMAIL_FROM` and `CLIENT_URL` (the front-end address used in the links) are needed in every environment. See the environment variable table in the README.

## Adding a New Mail Template

1. **Create the Pug file** in `src/view/email/`, for example `welcome.pug`, extending `baseEmail` (see the example above).

2. **Add the name** to the `TemplateNames` enum in `MailTemplate.ts`:

   ```ts
   export enum TemplateNames {
     passwordReset = 'passwordReset',
     confirmSignup = 'confirmSignup',
     confirmUpdateEmail = 'confirmUpdateEmail',
     welcome = 'welcome'
   }
   ```

3. **Create the template class** in `MailTemplate.ts`. The Pug file name goes in `template`, and `TOKEN` marks where the token is inserted. Build the link with `buildMailUrl`, which also encodes the query string:

   ```ts
   export class WelcomeTemplate implements MailTemplate {
     private readonly template = 'welcome'
     private readonly subject = 'Welcome to Online Manga'

     constructor(private readonly mailProcessor: MailProcessor) {}

     public async send(user: UserResponseDto): Promise<void> {
       const url = buildMailUrl('welcome/TOKEN', { email: user.email })
       await this.mailProcessor.send(this.template, this.subject, url)
     }
   }
   ```

4. **Add a `case`** to the `switch` in `MailProcessor.sendMail`:

   ```ts
   case TemplateNames.welcome:
     await new WelcomeTemplate(mailProcessor).send(this.user)
     break
   ```

5. **Queue the mail** from your request handler, with the data that the worker needs and the rollback for a permanent failure:

   ```ts
   await mailQueue.add(TemplateNames.welcome, {
     username: user.username,
     email: user.email,
     token,
     template: TemplateNames.welcome,
     userId: user.id,
     resetOnFailure: { verificationToken: null } // what to write back if the mail never goes out
   })
   ```

6. **Test it**: in an e2e test read the job with `waitForMailJob((data) => data.email === user.email && data.template === 'welcome')`.

## Mail in End-to-End Tests

- `Mail` uses nodemailer's `jsonTransport` when `NODE_ENV` is `e2e`, so no SMTP server is involved and `.env.e2e` needs no mail settings. Jobs complete quickly and deterministically.
- The worker runs **inside the test process**, exactly as in the application: it starts when a test file imports `app`, which imports `mail.worker.ts`. `testLifecycle.ts` closes it in its global `afterAll`.
- Tests read the jobs with `waitForMailJob(predicate)`. Only **completed** jobs are inspected, and the job data contains the raw `token`, which the test then uses (for example in `PATCH /confirm-signup/:token`).
- A user can have several jobs (a verification mail, then a reset mail), so a predicate must check the `template` as well as the `email`.
- `CLIENT_URL` must be set in `.env.e2e`: the template classes build their links with it even though nothing is sent.
- `clearMailQueue()` empties the queue; call it in the `beforeEach` of every test that reads mail jobs. The database is not reset between tests (it is seeded once), so such a test also uses `randomUser()` and never relies on an empty `users` table.

See [End-to-End Testing](./end-to-end-testing.md).

## Troubleshooting

| Symptom                                            | Likely cause                                                                                                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| No mail arrives in development                     | The worker is not running, Redis is down, or the `EMAIL_*` settings are wrong. Look for `Mail job <id> failed (attempt n/3, <template>)` in the logs |
| A job stays in the queue and is never processed    | The application process is not running, or `mail.worker.ts` was not imported (`app.ts` imports it). In a test, the file did not import `app`         |
| The user keeps a reset token after the mail failed | The failure handler did not run or `resetOnFailure` was not set by the handler that queued the job                                                   |
| The link in the mail opens the wrong site          | `CLIENT_URL` points to the wrong address                                                                                                             |
| The job fails with `CLIENT_URL is not set`         | Add `CLIENT_URL` to `.env` (and to `.env.e2e` for the tests)                                                                                         |
| An e2e test times out in `waitForMailJob`          | The predicate matches another template or e-mail, or the worker did not start (see [End-to-End Testing](./end-to-end-testing.md#troubleshooting))    |
| `Cannot find <name>.pug`                           | The Pug file name does not match the `template` property of the class                                                                                |

## Summary

- Handlers queue a `MailJobData` job; the worker renders a Pug template and sends it through `Mail`.
- A mail is defined by a Pug file, a `TemplateNames` value, a template class and a `case` in `MailProcessor.sendMail`.
- Jobs are retried three times with exponential backoff; after the last failure `resetOnFailure` is written back to the user.
- The transport is Brevo in production, your SMTP provider in development and `jsonTransport` in the e2e tests.
