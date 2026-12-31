# hyway
A collection of common functions I use in my projects

## Install

`npm install hyway`

What changed in each version, and what to change when you upgrade: [CHANGELOG.md](https://github.com/hynding/hyway/blob/master/languages/typescript/CHANGELOG.md).

## Usage

### Core

Import from "hyway" or "hyway/core"

### Web

Import from "hyway/web"

When using as a dependency from `node_modules` directly from HTML, you can use script type `importmap` with script modules:

```
<html>
  <head>
    <script type="importmap">
    {
      "imports": {
        "hyway/core": "./node_modules/hyway/dist/core/index.js",
        "hyway/web": "./node_modules/hyway/dist/web/index.js"
      }
    }
    </script>
    <script type="module" defer>
      import { Circle } from "hyway/core";
      import { Canvas2dRenderer } from "hyway/web";

      // ...
    </script>
  </head>
  <body>
    ...
  </body>
</html>
```

### Node.js

Import from "hyway/node"

`getHywayCommandResult(["build", "--check"], folder)` runs the hyway language's build over the project that `folder` is in. In this repository it is `npm run hyway -- build` (see "Building" in `docs/hyway/grammar.md`), and `["format"]` lays out the project's hyway files (`getFormattedHyway` for one text, `getFormattedHywayGame` for a game's; see "Formatting" there); the package has no command of its own yet. `findHywayRoot(folder)` finds the project a folder is in, and `readHywayFiles(root, "games/snake/hyway")` and `readHywayMaps(root)` read what `getHywayGameReport` takes.
