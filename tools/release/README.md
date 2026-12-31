# Release tool

Bumps and tags every changed hyway package on each push to master, writes its changelog and, via `.github/workflows/release.yml`, stages npm `hyway` for approval. Dependency-free; cucumber is a dev dependency for its scenarios in `features/release-versioning.feature` and `features/release-changelog.feature` (tag `@release`).

## How a version is picked

For each package in `packages.json`:

1. Find its latest tag, `<name>@v<version>` (for example `hyway@v1.2.0`, `hyway-core@v0.1.1`).
2. Read the non-merge commits since that tag that touch the package's `paths`.
3. Each commit asks for a bump; the largest one wins:

| Commit message                                         | Bump                |
| ------------------------------------------------------ | ------------------- |
| `feat!: ...`, `fix(core)!: ...`, `BREAKING CHANGE:` footer | major           |
| `feat: ...`, `feat(scope): ...`                        | minor               |
| `fix:`, `perf:`, `refactor:`, `revert:`, or any message that is not a conventional commit | patch |
| `docs:`, `test:`, `chore:`, `ci:`, `build:`, `style:`  | none                |

- **No tag yet**: the manifest's current version is released and tagged as is.
- **Manifest already above the tag** (someone bumped it by hand): that version is used, nothing is added.
- **No commits, or only "none" commits**: no release.

### Holding a package on one major version

Give a package `"maxMajor": <n>` in `packages.json` to keep it on major `n` (npm `hyway` and the crate `hyway-core` have `"maxMajor": 1`):

- A major bump that would pass `n` becomes a minor bump (`1.4.0` + `feat!:` releases `1.5.0`). A major bump below the cap still happens (`0.3.0` → `1.0.0`).
- Tags above the cap are ignored when finding the latest tag, so stray tags from before the cap (`hyway@v2.0.0`) don't steer the next release.
- A manifest version above the cap fails the release with a RangeError; raise `maxMajor` first.

Raise or remove `maxMajor` to let the next breaking change start a new major version.

The tool rewrites the manifest and every tracked lockfile that points at the package (`games/package-lock.json`, `games/Cargo.lock`, ...). The workflow then commits `chore(release): ... [skip ci]`, runs the tests, pushes the commit and tags together, and stages the npm package.

## Changelog

A package with `"changelog": "<file>"` in `packages.json` gets a section in that file for each release, in the release commit. npm `hyway` has one, `languages/typescript/CHANGELOG.md`, and packs it. The file must already exist and be tracked.

| Commit | Listed under |
| --- | --- |
| `feat!: ...` or a `BREAKING CHANGE:` footer | Breaking changes, with the footer's text |
| `feat:` | Added |
| `fix:` | Fixed |
| `perf:` | Faster |
| `refactor:`, `revert:`, or any message that is not a conventional commit | Changed |
| a type that asks for no release (`docs:`, `test:`, `chore:`, ...) | nowhere |

- **No pull request writes a section**, so branches never conflict over the file. What a reader sees is the commit's subject and its breaking footer, which ends at a blank line.
- **Corrections by hand are kept**: the tool only puts a new section above the newest one, and leaves a version that already has a section alone. To say more about a release, edit its section afterwards with a `docs:` commit; npm shows the edit from the next version on.

## Publishing to npm

Each new version of `hyway` is staged (`npm stage publish`): it waits, unseen by others, until the package's owner approves it.

**Approving.** On npmjs.com open the package's **Staged Packages** tab and approve the version with 2FA, or run `npm stage list hyway` and `npm stage approve <stage-id>`. Approve only the newest version, which holds every change before it, and reject the older ones: npm tags what it publishes `latest`.

**Settings.** The workflow signs in with npm trusted publishing, so there is no npm token. The package's settings on npmjs.com need a trusted publisher for GitHub Actions with **Organization or user** `hynding`, **Repository** `hyway`, **Workflow filename** `release.yml` and no **Environment name**. Leave `npm publish` unchecked under **Allowed actions**, so nothing goes public without approval; staging is always allowed. npm does not check these settings when they are saved, and a saved trusted publisher cannot be changed: delete it and add it again ([npm's documentation](https://docs.npmjs.com/trusted-publishers)).

**When it fails.** `ENEEDAUTH` means the repository or workflow does not match the settings. `E403 OIDC permission denied for this action` means something ran a direct `npm publish`. A failed stage leaves the version tagged but not staged. The next release stages the then newest version; to stage without waiting for one, use **Run workflow** on the Release workflow, on master. Do not re-run a failed run: it checks out its own old commit and stages that commit's version.

`hyway-core` is tagged but not published to crates.io.

## Commands

```sh
cd tools/release && npm install && npm test   # scenarios tagged @release
node tools/release/release.mjs                # from the repo root: bump what changed (writes files, prints outputs)
```

## Adding a package or a language

- **Another package in a supported ecosystem** (npm, cargo): add an entry to `packages.json` with `name`, `ecosystem`, `path` (the folder with the manifest) and `paths` (what counts as a change; defaults to `path`). Add `changelog` to give it one (see Changelog).
- **A new ecosystem**: add `src/ecosystems/<ecosystem>.mjs` exporting an object with `manifest`, `lockfile`, `readVersion(text)`, `writeVersion(text, version)` and `updateLockfile(text, { name, lockDir, packageDir, version })`, register it in `src/ecosystems/index.mjs`, add scenarios for it, then add the package to `packages.json` and its test and publish steps to `release.yml`.
