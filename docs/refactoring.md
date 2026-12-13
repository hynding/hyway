# Refactoring a project into reusable pieces

Point an agent at a project and ask it to use the `hyway-refactor` skill (`skills/hyway-refactor/SKILL.md`).

## Example prompts
- "Use hyway-refactor on `games/snake/typescript`."
- "Use hyway-refactor on https://github.com/<owner>/<repo>, TypeScript only, `src/utils` first."
- "Find duplicated logic across `games/` and extract it into `languages/`."

## What you get
- Behavior-pinning tests before any change.
- Small extractions, each with its own unit test.
- Generic helpers moved to `languages/typescript/src/core` and/or `languages/rust/core`; domain code stays in the project.
- A short report of what moved and what was left.

## Where things go
| Kind | Location |
| --- | --- |
| Generic helper (TS) | `languages/typescript/src/core/<area>/<fn>.ts` + test |
| Generic helper (Rust) | `languages/rust/core/src/<area>/...` + unit test |
| Game/domain rule | the project itself |

See also `AGENTS.md` for repo conventions.
