---
name: documentation
description: Maintain accurate backend documentation that matches the implementation.
---

# Documentation

- Treat the root `README.md` as the project documentation entry point; keep detailed implementation guides in `docs/`.
- Inspect relevant implementation and existing documentation before editing.
- Update directly affected documentation when behavior, architecture, configuration, environment variables, commands, or operations change.
- Keep documentation project-specific, accurate, and consistent with verified behavior.
- Do not copy detailed guides into skills. Skills contain concise agent decision rules and point to the relevant `docs/` guide.
- Avoid duplicate, speculative, or stale instructions. Flag conflicts between docs and implementation instead of silently choosing one.
