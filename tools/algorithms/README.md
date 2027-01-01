# The algorithms page

A page that shows the library's algorithms at work, published at `/algorithms/` on the site. It has a **lab** for each kind of problem: a small world, the methods that deal with it, and their steps to play or go through by hand.

| Section | Labs |
| --- | --- |
| Search and optimization | find a way, play to win, go down a landscape, visit every place |
| Machine learning | learn labels, learn a curve, find groups, take apart, what goes together, learn to act |
| Statistics and inference | weigh explanations, see what is hidden, follow a track, clean a picture, draw by weight |
| Reasoning and planning | draw conclusions, colour a map, make a plan |
| Patterns | divide and conquer, remember or be greedy |

What is set is in the address (`#paths?method=a-star&step=12`, only what differs from how the lab starts), so a link shows someone else the same thing. Some worlds can be pressed: to build a wall, add a sample, make a move. The arrow keys and Enter do the same. Below the findings are links to the functions at work, in TypeScript and in Rust.

## Run it

```sh
(cd languages/typescript && npm install && npx tsc -b tsconfig.esm.json --force)   # the library first
cd tools/algorithms && npm install && npm run build
npx --yes serve dist                                                              # the page alone
npm test                                                                          # its scenarios, in Chromium
npm run typecheck
```

The scenarios are in `features/tools/algorithms.feature` (tag `@algorithms`). They use the Chromium that Playwright finds; `npx playwright install --only-shell chromium` installs it.

## How it is made

**The page owns no algorithm.** A lab makes a world, hands it to `hyway/core` and says how to draw what comes back. The algorithms take no callbacks: a step is the result of a run with that many rounds and the same seed, or a part of the order that the result holds.

| Folder | Holds |
| --- | --- |
| `src/lab/` | what a lab is (`Lab`, its settings, runs, frames and marks) and what labs share; nothing here knows of the browser |
| `src/labs/<lab>/` | one lab each: `<name>Lab.ts`, its settings in `constants.ts`, its methods in `<NAME>_METHODS.ts`, and functions that turn results into marks |
| `src/labs/samples/` | the samples that several labs learn from |
| `src/view/` | the page: the list, the settings, the drawing, the player, the findings and the address |
| `steps/` | the step definitions of its scenarios |

- A **run** has a last step and gives the **frame** of any step: a note, marks to draw, findings and perhaps a table.
- A **mark** is a cell, a dot, a line or a text with a **tone**, a colour by its role. `algorithms.css` says what each tone looks like in light and dark.
- A lab is drawn as an SVG by the library's `NodeRenderer`, and played by its `createClock`.

## Adding to it

- **A method** to a lab that fits: an entry in its `*_METHODS.ts`, with the library functions it uses as `sources`.
- **A lab**: a folder with a `Lab`, and a line in `src/labs/LABS.ts`. The settings, the address, the player and the keys come by themselves.
- A function that is a method in Rust, and so not in a file of its own name, goes in `src/view/RUST_METHODS.ts`. A scenario follows every link to its file.
