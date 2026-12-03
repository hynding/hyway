---
name: hyway-project
description: Build, maintain, or refactor a project to my preferred conventions: domain-based file structure, clean-code principles, CI/CD and GitHub Pages deployment, configurable comment/documentation levels, and framework/package support.
---

# Hyway Project

> Status: in progress (folder structure and clean-code conventions done). See `skills/README.md` for the plan.

## Scope
- Domain-based file structure
- Clean-code principles, conventions and practices
- GitHub Pages deployment (public repos)
- Docker/container registry deployment
- Comment and supporting-document levels when generating code
- Framework and package support for implementing, updating and refactoring to standards

## Initial framework/package support
- pnpm (package manager)
- TypeScript
- Stencil
- Next.js
- Strapi
- Astro

## Comment levels
- None
- Minimal
- Standard
- Verbose

## Domain-based folder structure

Organize by business domain (what the code is about), not by technical layer (what the code is).

### Principles
1. **Group by domain, then by role.** `orders/order.service.ts`, not `services/order.service.ts`.
2. **Colocate.** Keep a domain's components, logic, types, tests, styles and docs together; things that change together live together.
3. **Public API per domain.** Each domain exposes an `index.ts` barrel; other domains import only from it, never from its internals.
4. **One-way dependencies.** `app` -> `domains` -> `shared`. Domains must not import from `app`; avoid cycles between domains. Enforce with lint rules (e.g. `eslint-plugin-boundaries` or `import/no-restricted-paths`).
5. **Shared is small and generic.** Only domain-agnostic code goes in `shared/` (ui primitives, utils, config). Promote code there only after a second real consumer exists.
6. **Name by ubiquitous language.** Use the terms the business uses; singular domain names are fine, but be consistent.
7. **Shallow nesting.** Max about 3 levels inside a domain; split into subdomains when a folder exceeds ~10 files.
8. **Tests next to code** (`*.test.ts`); end-to-end tests at the repo root or per app.
9. **Consistent file naming:** `kebab-case` files, `<name>.<role>.ts` suffixes (`.service`, `.model`, `.types`, `.test`).
10. **Package boundaries in monorepos.** Use pnpm workspaces: `apps/*` for deployables, `packages/*` for libraries.

### Reference layout (pnpm monorepo)
```
apps/
  web/                    # Next.js or Astro app
    src/
      app/                # routing, composition, providers (thin)
      domains/
        orders/
          components/
          order.service.ts
          order.types.ts
          order.test.ts
          index.ts        # public API
        catalog/
      shared/
        ui/
        lib/
        config/
  cms/                    # Strapi (src/api/<domain> is already domain-based)
packages/
  ui/                     # Stencil component library
  shared/                 # cross-app types and utilities
pnpm-workspace.yaml
```

### Framework mapping
- **Next.js:** keep `app/` routes thin; they compose from `domains/*`. Use private folders (`_components`) and route groups `(group)` for organization without affecting URLs.
- **Astro:** `src/pages` only routes; domain components, content and logic in `src/domains/*`.
- **Strapi:** keep its `src/api/<domain>` convention; share code via `src/components` and workspace packages.
- **Stencil:** one folder per component (`components/<name>/`) with tsx, css, spec and e2e files; group by domain in larger libraries.
- **TypeScript:** configure path aliases (`@domains/*`, `@shared/*`) and project references for packages.

### Anti-patterns
- Top-level `components/`, `services/`, `utils/` or `helpers/` dumping grounds
- Cross-domain deep imports (`orders/internal/x` from `catalog`)
- A `shared/` folder that grows into a second app
- Domains named after technology (`redux`, `api`) instead of the business

### Refactoring to this structure
1. Identify domains from the nouns and features in the code and docs.
2. Move one domain at a time, adding its `index.ts` and updating imports.
3. Add boundary lint rules, then run build, lint and tests after each move.
4. Keep commits small: moves only, no behavior changes.

## Clean-code conventions

### Naming
- Names reveal intent; avoid abbreviations, encodings and noise words (`data`, `info`, `manager`).
- Booleans read as questions (`isActive`, `hasAccess`); functions are verbs, types are nouns.
- One word per concept across the codebase.

### Functions
- Small, do one thing, one level of abstraction.
- At most 3 parameters; group more into a typed object.
- No boolean flag arguments; split into two functions.
- Prefer pure functions; separate commands (change state) from queries (return values).
- Use early returns and guard clauses instead of deep nesting.

### Structure and design
- Single responsibility per module; depend on abstractions at domain boundaries.
- DRY after the third repetition, not before; prefer duplication over the wrong abstraction.
- Composition over inheritance.
- No magic numbers or strings; use named constants or enums.
- Delete dead code; version control remembers it.

### TypeScript
- `strict` mode on; no `any` (use `unknown` and narrow).
- Model states with discriminated unions; make illegal states unrepresentable.
- Prefer `readonly` and immutability; validate external input at the boundary.

### Errors
- Throw or return typed errors; never swallow them silently.
- Fail fast with clear messages; handle errors at the layer that can act on them.

### Tests
- Fast, independent, repeatable; one behavior per test, named by behavior.
- Test public APIs of a domain, not internals.

### Tooling
- ESLint, Prettier and `tsc --noEmit` run via pnpm scripts (`lint`, `format`, `typecheck`, `test`) and in CI.

## TODO
- Define CI workflows (Pages, Docker) in detail
- Document per-framework setup steps
