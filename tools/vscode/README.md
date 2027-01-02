# hyway for VS Code

Writes `.hyway` files with the hyway toolchain running beside them, as the [browser editor](https://hynding.github.io/hyway/editor/) does:

- **Mistakes** as you type: everything that keeps a game from being written, underlined at its line and listed under Problems, in every file of the game, open or not. What a build only warns about, such as a name that hides a constant, is a warning there.
- **Suggestions** that fit where you are: types after `*`, transitions after `do`, events after `emit`, steps in a scenario, and otherwise names, fields and items. What a phrase takes and gives stands beside it, and Tab goes from one name to fill in to the next.
- **Format Document** lays a file out as `npm run hyway -- format` does.
- **Colours** for the language, and an **outline** of a file's items.

It reads a project from the folder that holds `hyway.yaml`, unsaved changes included, and follows what other programs change on disk. It writes nothing: run `npm run hyway -- build <game>` for the files a game writes.

## Install it

Build `hyway.vsix` in this repository:

```sh
(cd languages/typescript && npm install && npx tsc -b tsconfig.esm.json --force)   # the library first
cd tools/vscode && npm install && npm run package
code --install-extension hyway.vsix --force
```

Without the `code` command, use "Install from VSIX..." in the menu of VS Code's Extensions view. It needs VS Code 1.101 or newer.

The toolchain is packed into the file, whose version is that of the `hyway` library it was made from. After a change to the language, make and install it again.

## What it does not do

- Wrappings and language maps get suggestions, colours, the outline and formatting, but no mistakes: `npm run hyway -- check` finds those. A wrapping that a game can no longer call is a mistake in the game.
- It does not show what a game writes, play it or run its scenarios; the browser editor does.
- No going to a definition, renaming or quick fixes yet.

## How it is made

**It owns no logic.** What it says comes from `hyway/core`, the functions the command runs, so it cannot disagree with `hyway build`, and a new check in the library is in the next file made. Its colours are the site's and the editor's, `tools/editor/highlighting/hywayGrammar.mjs`.

| Folder | Holds |
| --- | --- |
| `src/project/` | which project and game a file is in, and what is not saved yet |
| `src/toolchain/` | the toolchain in a thread of its own, so that writing a game out holds up no other extension, and the messages between the two |
| `src/features/` | what VS Code asks for: problems, suggestions, formatting, the outline |
| `scripts/` | the build (esbuild), the packing and the run of the scenarios |
| `steps/` | the scenarios' steps, which run inside VS Code |

A game is written out again once typing rests for 200 ms, and never twice at once. A fault in the toolchain itself goes to the "hyway" log in the Output view.

## Test it

```sh
npm run typecheck
npm run package && npm test      # downloads VS Code; under xvfb-run where there is no display
VSCODE_VERSION=1.101.0 npm test  # in another version
```

The scenarios are in `features/tools/vscode.feature` (tag `@vscode`). They install `hyway.vsix` in a VS Code of their own and write in a copy of the project's hyway files.

## Publishing it

It is not on the Visual Studio Marketplace. That takes a publisher account there named as `publisher` in `package.json`, and `npx vsce publish --packagePath hyway.vsix` with that account's token, by hand or from a workflow.
