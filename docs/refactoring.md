# Refactoring a project into reusable pieces

Point an agent at a project and ask it to use the `hyway-refactor` skill (`skills/hyway-refactor/SKILL.md`).

## Example prompts
- "Use hyway-refactor on `games/snake/typescript`."
- "Use hyway-refactor on https://github.com/<owner>/<repo>, TypeScript only, `src/utils` first."
- "Find duplicated logic across `games/` and extract it into `languages/`."

## What you get
- Behavior-pinning cucumber scenarios before any change.
- Small extractions, each with its own scenario.
- Generic helpers moved to `languages/typescript/src/core` and/or `languages/rust/core`, named per `naming.md`; domain code stays in the project.
- A short report of what moved and what was left.

## Where things go
| Kind | Location |
| --- | --- |
| Generic helper (TS) | `languages/typescript/src/core/<area>/<getName>.ts`, steps in `languages/typescript/tests/` |
| Generic helper (Rust) | `languages/rust/core/src/<area>/<name>.rs`, steps in `languages/rust/core/tests/cucumber/steps/` |
| Shared scenario | `features/library/<area>.feature`, tagged `@typescript @rust` |
| Game/domain rule | the project itself |

See also `AGENTS.md` for repo conventions.
