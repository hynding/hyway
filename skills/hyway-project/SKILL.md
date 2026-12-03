---
name: hyway-project
description: Build, maintain, or refactor a project to my preferred conventions: domain-based file structure, clean-code principles, CI/CD and GitHub Pages deployment, configurable comment/documentation levels, and framework/package support.
---

# Hyway Project

> Status: drafted (structure, clean code, CI/CD, framework setup); templates pending. See `skills/README.md` for the plan.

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

## CI/CD workflows

All workflows live in `.github/workflows/` and use pnpm with caching. Pin action versions to a major tag (or SHA for third-party actions) and set least-privilege `permissions`.

### CI (every project): `ci.yml`
- Triggers: `pull_request` and `push` to `main`.
- Steps: checkout, `pnpm/action-setup`, `actions/setup-node` (`cache: pnpm`, Node from `.nvmrc` or `package.json` `engines`), `pnpm install --frozen-lockfile`, then `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- `concurrency` group per ref with `cancel-in-progress: true`.
- `permissions: contents: read`.

### GitHub Pages (public repos only): `pages.yml`
- Trigger: `push` to `main` plus `workflow_dispatch`.
- Build job: install, build static output (Astro `dist/`, Next.js with `output: 'export'` to `out/`, Stencil docs or storybook), then `actions/upload-pages-artifact`.
- Deploy job: `needs: build`, `actions/deploy-pages`, `environment: github-pages`.
- Permissions: `contents: read`, `pages: write`, `id-token: write`.
- Set the framework base path (`base` in Astro, `basePath` in Next.js) for project sites served at `/<repo>/`.
- Skip for private repos and for apps that need a server (Strapi, Next.js with SSR).

### Docker / container registry: `docker.yml`
- Triggers: `push` to `main`, version tags `v*`, and `workflow_dispatch`; build without pushing on pull requests.
- Steps: `docker/setup-buildx-action`, `docker/login-action` (default registry GHCR with `GITHUB_TOKEN`), `docker/metadata-action` for tags and labels, `docker/build-push-action` with `cache-from/to: type=gha`.
- Permissions: `contents: read`, `packages: write`.
- Tags: `latest` on `main`, semver on tags, short SHA always.
- Use a multi-stage `Dockerfile`: pnpm install and build stage, then a slim runtime stage running as a non-root user; add a `.dockerignore`.
- Best fit for Strapi and Next.js (standalone output) servers.

### Conventions
- Never commit secrets; use repository or environment secrets and OIDC where possible.
- Enable Dependabot for `github-actions`, `npm` and `docker` ecosystems.
- Per-framework build output: Astro `dist/`, Next.js `.next/` or `out/`, Stencil `dist/` and `www/`, Strapi `build/` plus server.

## Framework setup

Common to all: pnpm workspace, `strict` TypeScript, ESLint + Prettier, `.nvmrc`, `.editorconfig`, and the `lint`, `format`, `typecheck`, `test`, `build` scripts that CI calls. Prefer official scaffolding and check current docs for exact flags.

### pnpm
- Create with `pnpm init`; set `"packageManager": "pnpm@<version>"` and `engines.node`.
- Monorepo: `pnpm-workspace.yaml` with `apps/*` and `packages/*`; internal deps use `workspace:*`.
- Root scripts delegate with `pnpm -r` or `pnpm --filter <pkg>`.
- Commit `pnpm-lock.yaml`; CI installs with `--frozen-lockfile`.

### TypeScript
- Root `tsconfig.base.json` (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `isolatedModules`) extended by each package.
- Path aliases `@domains/*` and `@shared/*`; use project references for library packages.
- Run `tsc --noEmit` as `typecheck`.

### Next.js
- Scaffold: `pnpm create next-app@latest --ts --eslint --app --src-dir`.
- Keep `src/app` routes thin; domains in `src/domains/*`.
- `output: 'export'` for Pages, `output: 'standalone'` for Docker.
- Use server components by default; add `'use client'` only at leaves that need it.

### Astro
- Scaffold: `pnpm create astro@latest` (strict TypeScript template).
- `src/pages` for routes only; domains in `src/domains/*`; content collections for content.
- Set `site` and `base` for Pages; add UI framework integrations only when needed.
- Static output by default; adapter only for SSR.

### Stencil
- Scaffold: `pnpm create stencil` (component starter) in `packages/ui`.
- One folder per component (`.tsx`, `.css`, `.spec.tsx`, `.e2e.ts`), shadow DOM, a shared tag prefix (e.g. `hy-`).
- Enable docs and framework output targets (React/Angular wrappers) when consumed by apps.
- Publish or consume via `workspace:*`.

### Strapi
- Scaffold: `pnpm create strapi@latest` in `apps/cms` (TypeScript).
- Keep `src/api/<domain>` with content-type, controller, service and route; shared components in `src/components`.
- Config via `config/*.ts` reading environment variables; commit `.env.example`, never `.env`.
- Use Postgres in production (SQLite for local only); persist uploads outside the container.
- Deploy via Docker; do not publish to Pages.

## TODO
- Add example workflow and config templates under `skills/hyway-project/templates/`
- Define comment-level details and supporting-document options per level
- Add a refactor-to-standards checklist
- See `skills/README.md` for the full TODO list
