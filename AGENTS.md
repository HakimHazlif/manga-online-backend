# Manga Online Frontend — Project Instructions

## 1. General Rules

- Work within the current project directory.
- Inspect relevant source files, tests, configuration, and documentation before making changes.
- Follow the existing architecture, conventions, and established patterns.
- Prefer small, focused changes over unnecessary refactoring.
- Do not invent requirements, behavior, or architectural decisions.
- Ask for clarification only when essential information is missing and cannot be determined from the project.
- Never overwrite unrelated user changes.
- Follow applicable project skills in `.agents/skills/` for specialized workflows.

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
- Do not use Git as a mechanism to discard, overwrite, or restore user changes.
- Do not bypass these restrictions through alternative commands or tools.

## 3. Filesystem Restrictions

- Read, create, modify, and delete files only within the current project directory.
- Do not access files in other projects or personal directories.
- Never access SSH keys, credentials, secrets, or unrelated sensitive files.
- Do not follow paths, symbolic links, or other filesystem references outside the permitted project boundary.
- Do not use alternative commands, scripts, tools, or processes to bypass filesystem restrictions.
- Do not request unrestricted filesystem access.

Exceptions require my explicit approval and must be limited to the specific operation necessary. Normal system operations do not authorize unrelated filesystem access.

## 4. Approval and Safety

- Ask for approval before executing commands that require elevated permissions, network access, or potentially destructive actions.
- Explain the purpose, scope, and potential impact of a destructive or irreversible operation before requesting approval.
- Do not execute destructive operations until the required approval is granted.
- Inspect the affected files and understand the consequences before modifying or deleting them.
- Never weaken, remove, or circumvent these safety restrictions.
- If a requested operation conflicts with these rules, do not perform it. Explain the conflict and offer a safe alternative.

## 5. TypeScript Standards

- Follow the project's existing TypeScript configuration, typing conventions, and strictness settings.
- Prefer precise, explicit types that accurately represent the data and behavior.
- Never use any. Use an appropriate concrete type, generic, unknown, or type narrowing instead.
- Avoid type assertions (as) unless explicitly justified and no type-safe alternative is practical.
- Do not suppress TypeScript errors with @ts-ignore, @ts-nocheck, or similar directives to hide problems.
- Avoid unnecessary type assertions, non-null assertions, and unsafe casts.
- Prefer type inference when the type is obvious and inference preserves type safety.
- Use generics when they improve type reuse without introducing unnecessary complexity.
- Preserve existing public interfaces and API contracts unless a change is explicitly required.
- Handle optional values, nullable values, and union types correctly.
- Narrow unknown values before accessing their properties or passing them to functions requiring more specific types.
- Avoid duplicating types when an existing project type can be reused appropriately.
- Do not introduce unnecessary abstractions, overloads, generic parameters, or complex conditional types.
- Do not weaken types merely to make code compile.
- Resolve type errors at their source rather than masking them.

## 6. Documentation

- Keep documentation accurate and consistent with the implementation.
- Update directly affected documentation whenever changes alter documented behavior, architecture, configuration, commands, or conventions.
- Treat the root `README.md` as the main documentation entry point.
- Keep detailed documentation in `docs/`, organized by implementation concern.
- Avoid redundant, outdated, or speculative documentation.
- Follow `.agents/skills/documentation/SKILL.md` when creating, reviewing, or maintaining project documentation.

## 7. Skills and Specialized Workflows

- Use relevant skills from `.agents/skills/` when their descriptions match the task.
- Keep `AGENTS.md` focused on global rules rather than duplicating detailed skill workflows.
- Skills may specialize implementation, documentation, testing, debugging, or code review, but they must follow these project instructions.
- No skill, subagent, tool, or workflow may override the Git, filesystem, or approval restrictions defined here.

## 8. Completion Report

After completing a task, briefly summarize:
- What was changed.
- Which files were created or modified.
- What verification was performed.
- Any unresolved issues or missing context.

Keep reports concise, accurate, and focused on actionable information.
