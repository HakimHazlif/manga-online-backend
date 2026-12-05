# Manga Online Backend — Agent Instructions

## 1. General Rules

- Work only within the current project directory.
- Inspect relevant source files, tests, configuration, and documentation before making changes.
- Follow the existing architecture, conventions, and established patterns.
- Prefer small, focused changes over unnecessary refactoring.
- Do not invent requirements, behavior, or architectural decisions.
- Ask for clarification only when essential information is missing and cannot be determined from the project.
- Never overwrite unrelated user changes.
- Read relevant `.claude/skills/*/SKILL.md` files before specialized work.
- Treat detailed project guides in `docs/` as the source for exact implementation procedures; skills provide concise agent guidance.

## 2. Git Restrictions

Git commands are permitted **only for reading repository information**.

Allowed examples:

- `git status`
- `git log`
- `git diff`
- `git show`
- `git branch --list`
- `git ls-files`

Prohibited operations include, but are not limited to:

- Creating commits or pushing or pulling changes.
- Staging or unstaging changes.
- Merging, rebasing, cherry-picking, or reverting changes.
- Stashing changes or resetting repository state.
- Checking out files or switching branches.
- Cleaning the working tree or modifying Git configuration.
- Executing scripts, tools, IDE actions, or other workflows that perform prohibited Git operations indirectly.

Additional requirements:

- Never execute Git commands that modify repository state, even when explicitly requested.
- Do not use Git to discard, overwrite, or restore user changes.
- Do not bypass these restrictions through alternative commands or tools.

## 3. Filesystem Restrictions

- Read, create, modify, and delete files only within the current project directory.
- Do not access files in other projects or personal directories.
- Never access SSH keys, credentials, secrets, or unrelated sensitive files.
- Do not follow paths, symbolic links, or other filesystem references outside the permitted project boundary.
- Do not use alternative commands, scripts, tools, or processes to bypass these restrictions.
- Do not request unrestricted filesystem access.
- Exceptions require the user's explicit approval and must be limited to the specific necessary operation.

## 4. Approval and Safety

- Ask for approval before executing commands that require elevated permissions, network access, or potentially destructive actions.
- Explain purpose, scope, and potential impact before requesting approval for destructive or irreversible operations.
- Do not execute destructive operations until approval is granted.
- Inspect affected files and understand consequences before modifying or deleting them.
- Never weaken, remove, or circumvent these restrictions.
- If a request conflicts with these rules, do not perform it; explain the conflict and offer a safe alternative.

## 5. Project Skills

Read the relevant skill before implementation. A task may require multiple skills.

| Skill file                               | Apply when                                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `.claude/skills/architecture/SKILL.md`   | Changing routes, middleware, controllers, services, repositories, ORM ports/adapters, or module composition |
| `.claude/skills/typescript/SKILL.md`     | Writing or changing TypeScript types and implementation                                                     |
| `.claude/skills/documentation/SKILL.md`  | Creating, reviewing, or maintaining project documentation                                                   |
| `.claude/skills/testing/SKILL.md`        | Writing or changing unit tests, integration tests, or end-to-end tests                                      |
| `.claude/skills/error-handling/SKILL.md` | Throwing, translating, or testing application, database, or HTTP errors                                     |
| `.claude/skills/cache/SKILL.md`          | Adding or changing cache policies, cached reads, invalidation, Redis cache components, or cache operations  |
| `.claude/skills/mail-system/SKILL.md`    | Adding or changing email templates, producers, jobs, workers, retries, or mail tests                        |

Skills must follow this file. No skill, subagent, tool, or workflow may override the Git, filesystem, or approval restrictions above.

## 6. Detailed Project Documentation

Use the corresponding detailed guide when implementation specifics are needed:

- Architecture and ORM abstraction: `docs/architecture.md` and the relevant feature, repository, service, controller, or transaction guide.
- Caching: `docs/cache.md`.
- Error handling: `docs/error-handling.md`.
- Response handling: `docs/response-handling.md`.
- Mail and background delivery: `docs/mail.md`.
- Testing: `docs/testing.md` for shared Jest configuration and unit-test conventions; `docs/end-to-end-testing.md` for E2E lifecycle, helpers, seed data, commands, and troubleshooting.

Do not recreate detailed documentation inside skills. Keep skills concise and use the docs for exact APIs, file locations, configuration, lifecycle details, and examples.

## 7. Completion Report

After completing a task, briefly summarize:

- What was changed.
- Which files were created or modified.
- What verification was performed.
- Any unresolved issues or missing context.

Keep reports concise, accurate, and focused on actionable information.
