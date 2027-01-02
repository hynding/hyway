# The hyway editor

A page that edits a game's `.hyway` files in the browser, published at `/editor/` on the site. Pick a game and a file, and as you type it:

- colours the file as the site does,
- offers phrases that fit where you are: types after `*`, transitions after `do`, events after `emit`, steps in a scenario, and otherwise names, fields and items,
- lists the problems that keep the game from being written, each at its line, and the warnings a build gives, which keep it from nothing,
- shows every file the game writes, with the lines that differ from the project's marked, and pictures drawn,
- plays the game as it is written there (its TypeScript one, on the element board), and starts it again when a change writes something else,
- runs the game's scenarios, and lists each that fails among the problems, at the step that failed.

Format lays the open file out as `npm run hyway -- format` does. Changes stay in the browser (`localStorage`) until they are undone.

## Saving

The page has no account and writes nowhere. Under Changes, copy a file and open it on GitHub, where "Create a new branch and start a pull request" proposes it; or download it. The written-out files are not part of that: run `npm run hyway -- build <game>` on the branch and commit what it writes, or the pull request's `hyway` job fails.

## Run it

```sh
(cd languages/typescript && npm install && npx tsc -b tsconfig.esm.json --force)   # the library first
cd tools/editor && npm install && npm run build
npx --yes serve dist                                                              # the page alone
npm test                                                                          # its scenarios, in Chromium
npm run typecheck
```

The scenarios are in `features/tools/editor.feature` (tag `@editor`). They use the Chromium that Playwright finds; `npx playwright install --only-shell chromium` installs it.

## How it is made

**The page owns no logic.** What it says of a game comes from `hyway/core`, the same functions the command runs, so it cannot disagree with `hyway build`.

| Folder | Holds |
| --- | --- |
| `src/project/` | the project the page edits, what was changed here, and where GitHub edits a file |
| `src/toolchain/` | the toolchain in a worker, so that writing a game out never holds up typing, and the messages between the two |
| `src/writing/` | the text being written ([CodeMirror](https://codemirror.net)): colours, offers, marks |
| `src/view/` | the lists, the problems, the changes and the written-out files |
| `highlighting/` | the grammar for `.hyway` files, shared with the site and the VS Code extension, and the theme, shared with the site |
| `scripts/` | the build: esbuild, and the hyway files, wrappings and maps of the repository in `project.json` |
| `src/play/` | the written-out files made loadable: types taken out ([sucrase](https://github.com/alangpierce/sucrase)), imports turned to `library/`, all put in the browser's cache, and the service worker that answers for them |
| `src/scenarios/` | asking for the scenarios and placing what fails in the hyway files |
| `src/library/` | what a game's tests import: stand-ins for `@cucumber/cucumber` and `node:assert/strict`, and the runner over cucumber's own parser and expressions |

**Playing.** A page needs real addresses for its modules, styles and pictures, and a written-out game has none. So the toolchain's worker puts the game's files in a cache, and a service worker (`playWorker.js`) answers from it for every address under `play/`, and for no other. The game plays in a frame, and its scenarios run in a worker of their own, which is stopped after 10 seconds. `scripts/getLibraryScripts.mjs` lists what a game may import: `hyway/core`, `hyway/web` and the folders of `hyway/web` that written-out pages use. Where a browser has no service workers (some private windows), the editor says so and does the rest.

A game is written out again once typing rests for 200 ms, and never twice at once. Prettier and the grammars of other languages load when a file that needs them is first shown.

## What it does not do yet

- Rust is shown as it was written, not laid out: rustfmt does not run in a browser.
- Rust is not compiled, so only the TypeScript game plays and only its scenarios run. TypeScript's types are not checked either: what only they would find shows when the game runs, or in CI.
- Wrappings and language maps are read, not edited: checking them takes the libraries' sources.
- Items as forms and scenarios as tables, which the plan also names. In VS Code, use the extension in `tools/vscode`.
