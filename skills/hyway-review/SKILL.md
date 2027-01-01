---
name: hyway-review
description: Assist code reviews with strict adherence to clean-code principles. Use when reviewing a diff, pull request, or file for readability, design, naming, function size, error handling, tests, and structure.
---

# Hyway Review

> Status: drafted. See `skills/README.md` for the plan. Conventions are shared with `hyway-project`.

## Approach
1. Read the whole diff and the surrounding code before commenting.
2. Review strictly against the checklist below; cite file and line for every finding.
3. Report only findings that matter; no praise padding, no restating the diff.
4. Propose a concrete fix for each finding; show a short snippet when it clarifies.
5. Do not change code unless asked; review is read-only by default.

## Severity
- **Blocker:** bug, security issue, data loss, broken contract, missing error handling on a critical path.
- **Major:** clean-code violation that harms maintainability (large function, wrong abstraction, hidden coupling, untested behavior).
- **Minor:** naming, small readability, consistency.
- **Nit:** optional preference; label it as such and keep it rare.

Strict mode: Blockers and Majors must be resolved before approval; Minors should be resolved or justified.

## Checklist

### Naming
- Names reveal intent; no abbreviations, encodings or noise words (`data`, `info`, `manager`).
- Booleans read as questions; functions are verbs; types are nouns.
- One word per concept across the codebase.

### Functions
- Small, one thing, one level of abstraction.
- At most 3 parameters; no boolean flag arguments.
- Commands and queries separated; side effects explicit.
- Guard clauses and early returns instead of deep nesting.

### Design
- Single responsibility per module; dependencies point inward (`ui` -> adapters -> domain -> `hyway/core`; see AGENTS.md, Architecture).
- No cross-context deep imports; contexts use each other's `index.ts` / `mod.rs` only, and games never import each other.
- No duplication of knowledge; no premature abstraction either.
- No magic numbers or strings; no dead or commented-out code.
- Composition over inheritance.

### TypeScript
- No `any`, unchecked casts or non-null assertions without justification.
- Discriminated unions model states; external input validated at the boundary.
- `readonly` and immutability preferred.

### Errors
- No swallowed errors or empty `catch`; messages are actionable.
- Errors handled at the layer that can act on them.

### Comments
- Comments explain why, not what; stale or redundant comments are findings.
- Match the comment level chosen for the project (None, Minimal, Standard, Verbose).

### hyway files (`.hyway`)
- Follows `docs/hyway/grammar.md`: no front matter that repeats the file's place or the project's version, title as the canonical phrase and kind (or the topic's name), each field in the layout its length calls for, blocks indented four spaces and in order, no code fences, no headings below level 2, no invented syntax. `npm run hyway -- format --check` passes, which covers all of this but the names and the syntax.
- A wrapping matches the export it wraps in every language listed under `Wraps` (`npm run hyway -- check` passes; refusals and `called as` lines that do more than hand the inputs over are read by eye); every idiom has a `because`.
- A line in `languages/hyway/unwrapped.yaml` gives a reason that holds: a hyway file could not use the export. "Not needed yet" is no reason; it gets a wrapping.
- The logic after `Then` calls only phrases that have a wrapping or are items of the same game; every name resolves and is underscored where it is introduced; every function path ends in `give`.
- A call of an export that takes rules has one `where` line under it for each, and a condition that several rules share is a predicate of its own.
- Scenarios in the file are the same as the feature file's, and every step sentence has its meaning under `## Steps` (or in a wrapping's `Steps` block).
- What starts a new state is a creation (`(+)`), `## Layout` lists every topic under `topics`, and `reports: events` is there only when a renderer uses the events.
- A change that makes written-out code do more work than careful hand-written code is listed in `docs/hyway/optimization.md` with when it will be dealt with, and one made for speed gives its numbers from `tools/benchmark` before and after.
- Short forms are used and safe: no label a heading already says, no `And` after `Then`, and no bare field name or choice word that two things in scope could answer to.
- Code and the `.hyway` file that describes it changed together, and `npm run hyway -- build --check` passes: a written-out file is never edited by hand.
- A new game, or a new option, action or button of one, is played by `tools/parity` too (its README says where), and its scenarios (`@parity`) pass: both engines and their pages must be impossible to tell apart.

### Algorithms
- A search, optimizer, learner or reasoner that `docs/algorithms.md` lists is called from the library, not written again.
- A new one knows no problem, draws its random numbers in the same order in both languages, and is in the catalogue and in a lab of `tools/algorithms` (its `@algorithms` scenarios pass). What could be faster is listed there with when to take it on.

### Tests
- New behavior and bug fixes have tests; each test checks one behavior and is named by it.
- Tests are fast, independent and avoid testing internals.

### Structure and tooling
- Files live in the right context and are named per `docs/naming.md` (one export per file, named after it).
- Lint, format, typecheck, tests and coverage pass (AGENTS.md, Linting and Coverage); no new entries in `eslint-suppressions.json`, and every Rust `#[expect]` has a real reason. CI workflow changes are least-privilege and pinned.
- No secrets or generated artifacts committed.
- Commits that touch a released package are conventional commits whose subjects make sense to someone who uses it, and a breaking one names the changed exports and their replacements in a `BREAKING CHANGE:` footer: the release copies both into the changelog. The pull request adds no changelog section itself.

## Output format
```
## Summary
<1-3 sentences: overall verdict and biggest risk>

## Findings
### Blocker
- `path/file.ts:42` <issue>. Why it matters. Fix: <suggestion>
### Major
...
### Minor
...
### Nit
...

## Verdict
Approve | Approve with minor changes | Request changes
```
Omit empty severity sections. Request changes if any Blocker or Major remains.
