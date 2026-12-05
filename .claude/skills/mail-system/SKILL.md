---
name: mail-system
description: Add or modify asynchronous email flows using the project's BullMQ, worker, template, and rollback conventions.
---

# Mail System

- Consult `docs/mail.md` for exact implementation and operational details.
- Request handlers enqueue mail jobs; they must not send SMTP mail directly or wait for delivery.
- Keep job data self-contained: the worker is designed not to query the database. Include required worker data and rollback metadata only.
- Preserve the existing `MailJobData`, `TemplateNames`, `MailTemplate`, `MailProcessor`, `Mail`, and `buildMailUrl` patterns.
- A new template requires coordinated changes: Pug file in `src/view/email/`, enum value, template class, `MailProcessor.sendMail` switch case, queue producer, and end-to-end coverage.
- Build links with `buildMailUrl`, preserving the `TOKEN` placeholder convention and encoded query parameters. Do not construct frontend URLs ad hoc.
- Set `resetOnFailure` to the exact user-field update needed if delivery permanently fails. Do not omit rollback for token-based flows.
- Preserve queue retry/backoff and retention settings unless explicitly required.
- The worker runs in the API process. Preserve its import/listener wiring and graceful shutdown order; close it before Prisma and Redis.
- Preserve environment transports: production SMTP, development SMTP, and e2e `jsonTransport`.
- E2E tests inspect completed jobs with `waitForMailJob`; match both recipient and template. Ensure `CLIENT_URL` is set in every environment that builds links, including `.env.e2e`.
- Do not log or expose raw tokens or sensitive mail payloads unnecessarily.
