# hyway (the language)

`.hyway` files that present the hand-written libraries to the hyway language. Start with `docs/hyway/guide.md`; the reference is `docs/hyway/grammar.md`.

**Status.** `hyway build` reads the wrappings to write the games that have hyway files (see "Building" in `docs/hyway/grammar.md`). `npm run hyway -- check`, at the repository's root, compares each wrapping with the library exports it names ("Wraps" in the grammar), so change the two together. `npm run hyway -- format` lays the files out ("Formatting" there); a pull request fails when one differs. Both read the maps ("Maps" in the grammar): after a change to one, run `npm run hyway -- build` and commit what it writes.

## Layout

```
core/<area>/<canonical-phrase>.hyway   a wrapping: one export of hyway/core and hyway-core under its canonical phrase
unwrapped.yaml                         the exports that have no wrapping, each with its reason
maps/<language>.yaml                   how that language spells names, types, values and simple operations in written-out code
```

Folders mirror the libraries (`languages/typescript/src/core/<area>`, `languages/rust/core/src/<area>`), in kebab-case.

## What is wrapped

The files under `core/` are the list: a file's name is the phrase, and its folder is the export's. They cover what `hyway/core` and `hyway-core` export and a hyway file can use. `unwrapped.yaml` lists every other export, or the folder it is in, with the reason it has no wrapping, and `npm run hyway -- check` fails for an export that is in neither. What two of them do differently from most:

- An export that only TypeScript has is wrapped for TypeScript alone, and its notes say so. A page may call it; a game that calls it cannot be written in Rust, and `hyway build` says which phrase is missing.
- A type that is one of several shapes, or holds itself (`json value`, `markdown block`, `isolation tree`), lists no fields. A hyway file hands it from one phrase to another and cannot look inside.

The games themselves are in `games/<game>/hyway/`.

## Rules

- hyway never writes into `languages/typescript` or `languages/rust`. A wrapping describes an export; the export stays hand-written.
- One wrapping per export, titled with the canonical phrase from `docs/naming.md` and its kind (`# ramped number (%)`), in a file named after it. No front matter: this folder says the file is a wrapping, and `hyway.yaml` at the repository's root holds the format's version.
- A wrapping's scenarios are the export's existing scenarios from `features/library/`, so they run in every wrapped language.
- An idiom (`called as`, `written as`, `providing`, `changing`, an unusual name) always carries a `because`.
- No code fences: what the toolchain reads is indented four spaces, as `docs/hyway/grammar.md` sets out.
