# hyway
This is an intentionally dependency-free monorepo of common functionality I've written and used across projects.

Among it are the well-known algorithms for searching, optimizing, learning and reasoning, in TypeScript and Rust with the same names and results; see [docs/algorithms.md](docs/algorithms.md). The [algorithms page](https://hynding.github.io/hyway/algorithms/) shows each of them at work, one step at a time.

It is also the home of the hyway language: `.hyway` files that describe a rule once, in Markdown, YAML and Gherkin, to be written out in every supported language. All eight games are written from it, with `npm run hyway -- build`; see `docs/hyway/guide.md`. The [editor](https://hynding.github.io/hyway/editor/) changes them in the browser, shows the code they write, and plays the result. The [VS Code extension](tools/vscode/README.md) shows mistakes and offers phrases as you type there.
