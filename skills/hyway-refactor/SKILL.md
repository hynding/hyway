---
name: hyway-refactor
description: Refactor a target project into small, test-driven, reusable methods and variables, extracting generic ones into the hyway languages libraries (languages/typescript/src/core, languages/rust/core). Use when the user points to a project, directory or repo and asks to refactor, extract, deduplicate or make code reusable.
---

# Hyway Refactor

Given a target project (path or repo), break its code into small, tested, reusable units.

## Inputs
Ask for or infer: target path, language(s), and scope (whole project or specific files). Default to the smallest useful scope.

## Process
1. **Survey.** Read the target and `languages/typescript/src/core` / `languages/rust/core/src`. List existing helpers that can replace local code; `docs/algorithms.md` says which search, optimizer, learner or reasoner to reach for.
2. **Find candidates.** Long functions, repeated logic, magic numbers/strings, inline math, grid/array/random utilities, nested conditionals.
3. **Characterize first.** Before changing code, make sure cucumber scenarios pin current behavior; add them if missing. Run them green.
4. **Extract in small steps (red/green/refactor).** One extraction per step: write a failing cucumber scenario for the new function, move the code, keep scenarios green, commit-sized diffs.
   - Functions: single responsibility, pure where possible, at most 3 params, no boolean flags.
   - Separate pure logic from I/O, state and rendering.
   - Constants: name magic values; group them in a constants module.
5. **Classify each extraction.**
   - *Generic* (no domain knowledge) -> add to `languages/<lang>/` core in a matching path, one exported item per file, named per `docs/naming.md`; in every language the project uses, covered by one shared scenario in `features/library/<area>.feature` tagged with each language (`@typescript`, `@rust`).
   - *Domain-specific* -> keep in the project, in its own small module.
6. **Rewire.** The project imports from `hyway/core` / `hyway-core`; delete the local copies.
7. **Verify.** Run all tests and typechecks for the project and for any `languages/` code touched; behavior must be unchanged.
8. **Report.** List what was extracted, where it lives, and anything intentionally left alone.

## Rules
- Do not change behavior while refactoring; fix bugs in a separate step.
- Do not add dependencies or restructure unrelated code.
- Keep TypeScript and Rust APIs equivalent in name and behavior (`docs/naming.md`).
- Tests are cucumber scenarios; do not add other test runners.
- A generic extraction that lands in `languages/` gets a wrapping in `languages/hyway/`, or a reason in its `unwrapped.yaml` when no `.hyway` file could use it (see `hyway-write`; `npm run hyway -- check` fails without either), and a `.hyway` file that describes refactored code is updated with it.
- Reference `docs/refactoring.md` and `AGENTS.md`; follow `hyway-review` standards.
