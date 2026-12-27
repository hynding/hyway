# Hyway AI Skills

A home for my AI agent skills. Each skill lives in its own folder (`skills/<skill-name>/SKILL.md`) and this README is the index and plan.

## Planned skills

### Hyway Project (`hyway-project`)
Builds and/or maintains my preferred project conventions, including but not limited to:
- Domain-based file structure
- Adherence to clean-code principles, conventions and practices
- GitHub deployments to Pages (if public) and any desired targets and/or CI actions
- Options for handling various levels of comments and/or supporting documents when generating code
- Framework and package support for implementing, updating and/or refactoring to project standards
- Other helpful suggestions

### Hyway Review (`hyway-review`)
Assists code reviews with strict adherence to clean-code principles.

### Hyway Refactor (`hyway-refactor`)
Points at a project and refactors it into small, test-driven, reusable methods and variables, moving generic ones into `languages/`. See `docs/refactoring.md`.

### Hyway SaViG (`hyway-savig`)
Works effectively and efficiently with my [savig](https://github.com/hynding/savig) GitHub project to create animated assets.

### Hyway Write (`hyway-write`)
Writes and maintains `.hyway` files, the hyway language's documents: wrappings of library exports in `languages/hyway/` and games in `games/<game>/hyway/`. See `docs/hyway/guide.md`.

## Status

| Skill | Status |
| --- | --- |
| hyway-project | Drafted (templates pending) |
| hyway-review | Drafted |
| hyway-refactor | Drafted |
| hyway-savig | Drafted (recipes pending) |
| hyway-write | Drafted (`hyway build` writes a game's files; see `docs/hyway/grammar.md`, Building) |

## Open questions

- ~~Which frameworks/packages should `hyway-project` support first?~~ Answered: pnpm, TypeScript, Stencil, Next.js, Strapi, Astro.
- ~~What comment levels should be offered?~~ Answered: None, Minimal, Standard, Verbose.
- ~~Which deployment targets beyond GitHub Pages?~~ Answered: Docker/container registry.
- What default output location and naming should `hyway-savig` use for generated assets?

## TODO

### hyway-project
- [ ] Add example workflow and config templates under `skills/hyway-project/templates/` (`ci.yml`, `pages.yml`, `docker.yml`, `Dockerfile`, `.dockerignore`, ESLint/Prettier/tsconfig, `pnpm-workspace.yaml`)
- [ ] Define what each comment level (None, Minimal, Standard, Verbose) means in practice, with examples
- [ ] Define supporting-document options (README, ADRs, CHANGELOG, API docs) per level
- [ ] Add a refactor-to-standards checklist for existing projects

### hyway-review
- [ ] Add before/after examples for common findings
- [ ] Add framework-specific checks (Next.js, Astro, Stencil, Strapi)
- [ ] Decide whether review output should also be postable as GitHub PR review comments

### hyway-savig
- [ ] Add worked recipes (logo reveal, loading spinner, character walk cycle, UI micro-interaction)
- [ ] Confirm default output location and naming for generated assets

### Space-wide
- [ ] Verify each `SKILL.md` loads correctly in Copilot CLI and Claude Code
- [ ] Add install/usage instructions for this skills folder
