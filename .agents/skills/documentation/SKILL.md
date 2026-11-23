---
name: documentation
description: Create, review, and maintain accurate, concise documentation for the Manga Online frontend. Use when creating or updating README.md, docs/, architecture guides, implementation guides, setup instructions, or documentation affected by code changes.
---

# Frontend Documentation

## Purpose

Maintain clear, accurate, and useful documentation for the Manga Online frontend based on its actual implementation.

- Root `README.md` is the main documentation entry point.
- `docs/` contains detailed documents organized by implementation concern.
- Source code, tests, and configuration are the primary evidence of current behavior.

## Workflow

### 1. Investigate

Before writing or updating documentation:

1. Inspect the existing README, `docs/`, and relevant project instructions.
2. Identify the relevant source files, tests, types, dependencies, and configuration.
3. Trace related implementation flows when necessary to understand actual behavior.
4. Review existing documents to identify inaccuracies, gaps, duplication, and outdated information.

Do not infer behavior from filenames, directory names, or dependency declarations alone.

### 2. Plan

Determine the smallest useful set of documentation changes.

- Update existing documents instead of creating duplicates.
- Create a separate document when a topic has enough distinct content to justify one.
- Keep closely related topics together when this improves readability.
- Avoid documenting implementation details that provide little value to developers.

If essential project context is missing, identify the specific file or information needed and explain why. Ask me to provide it only when it is necessary to proceed accurately.

If the missing context does not prevent useful progress, document verified information and identify the remaining uncertainty.

### 3. Write

Write documentation that is:

- Clear and understandable to developers unfamiliar with the implementation.
- Concise, technically accurate, and logically organized.
- Consistent in terminology and Markdown formatting.
- Focused on responsibilities, behavior, architecture, workflows, conventions, and constraints.
- Practical, with verified commands and representative code examples where useful.

Explain how important mechanisms work and how different parts interact. Explain design motivations only when supported by reliable project evidence.

Do not invent features, architectural decisions, workflows, or requirements. Explicitly identify unresolved uncertainties rather than presenting assumptions as facts.

Avoid line-by-line code explanations, unnecessary introductory material, repeated content, and overly detailed descriptions of obvious implementation details.

### 4. Maintain README.md

Keep the root `README.md` concise and useful as the central navigation point.

Include relevant sections based on the actual project, such as:

- Project overview and purpose.
- Main technologies.
- Prerequisites and development setup.
- Available scripts and commands.
- Environment configuration, without exposing secrets.
- High-level architecture and directory organization.
- Testing and troubleshooting.
- Links to detailed documents in `docs/`.

Do not duplicate entire detailed guides in the README. Link to the relevant documents instead.

### 5. Organize docs/

Each document in `docs/` must have a clear scope and a descriptive filename.

Potential topics include architecture, feature organization, UI components, API communication, authentication, state management, data fetching and caching, forms, testing, and development workflows.

These are examples, not mandatory documents. Create only documents justified by the actual implementation.

Where relevant, explain:

- Purpose and scope.
- Relevant files and directories.
- Responsibilities and boundaries.
- Implementation and data flows.
- Dependencies and integration points.
- Existing conventions and constraints.
- Usage, development, testing, or troubleshooting procedures.

Use links to related documents instead of repeating their content. Keep the documentation structure easy to navigate and extend.

### 6. Keep Documentation Synchronized

Whenever implementation work changes documented behavior, architecture, configuration, commands, or conventions, update all directly affected documentation in the same task.

When maintaining existing documentation:

1. Verify its claims against the current implementation.
2. Correct inaccurate or outdated statements.
3. Update affected links, examples, and references.
4. Remove obsolete or redundant content.
5. Preserve accurate information that remains useful.

Do not modify unrelated documents unnecessarily.

If documentation conflicts with the implementation, investigate the discrepancy rather than silently assuming which behavior was intended. Ask for clarification when the intended behavior cannot be established and materially affects the documentation.

### 7. Verify

Before finishing:

- Check technical claims against the relevant implementation.
- Verify filenames, directory paths, commands, and internal links.
- Check Markdown structure and consistency.
- Run appropriate documentation checks when available and practical.
- Review the final diff to ensure only intended files changed.

Do not claim that a command, test, link, or behavior was verified unless it was actually checked.

Follow all project-wide Git, filesystem, and approval restrictions defined in `AGENTS.md`. This skill does not override those restrictions.

## Completion Report

After completing the task, briefly report:

- Documents created.
- Documents updated.
- Important corrections or gaps addressed.
- Verification performed.
- Essential missing context or unresolved uncertainties.

Keep the report concise and focus on actionable findings.
