# Games

`2048`, `snake`, `runner`, `match-tile-group`, `ice-slide`, `queue-sort`, `shepherd` and `inner-circle`, each with `typescript/` and `rust/` logic and a `ui/` directory:

- `ui/svg/` – SVG assets shared by the TypeScript and Rust UIs.
- `ui/dom-elements/`, `ui/dom-canvas/` – two renderers; each has `typescript.ts` and `rust.ts` (WebAssembly) entry points.

Each game's `hyway/` folder holds it written in the hyway language (`game.hyway` plus one file per feature topic). Its logic, features, tests and engine adapters, its whole page (`hyway/page.hyway`) and its pictures (`hyway/pictures.hyway`) are written from there with `npm run hyway -- build` (at the repository's root) and committed; change the hyway files, never the written-out ones, since `npm run hyway -- build --check` fails in CI when they differ. See `docs/hyway/guide.md`.

On the site each game's page shows its code in tabs beside the game. Snake, Runner and Inner circle pause, and Queue sort's Solve stops, when the player switches to another tab of the page or of the browser (`bindPageLeave` from `hyway/web`); the other games wait for the player anyway.

Build and serve (the Rust path needs `rustup target add wasm32-unknown-unknown` and `cargo install wasm-bindgen-cli`):

```sh
npm install
npm run build:ui:snake        # or build:ui:2048 / build:ui:runner / build:ui:match-tile-group / build:ui:ice-slide / build:ui:queue-sort / build:ui:shepherd / build:ui:inner-circle; add `-- --skip-wasm` for TypeScript only
npx serve snake/ui            # open /dom-elements/index.html?engine=rust
```

`tools/parity` plays every game on both engines at once, in both renderers, and fails CI when a player could tell them apart.

## Runner

An infinite runner in a wide 2.4:1 view (close to the 2.39:1 cinema ratio). The stage spans the page width with no bars; the site embeds it in a frame of the same ratio.

| Key (or swipe) | Action | Gets past |
| --- | --- | --- |
| ↑ / W | jump | hurdle |
| ↓ / S | slide (in the air: drop fast, then slide on landing) | beam |
| → / D | shoot | drone |
| ← / A | kick backward | brute chasing from behind |

Space pauses, Enter restarts after a loss. Attacks run while jumping or sliding, and an action that can't run yet (a jump in the air, a second shot) waits a few ticks for its chance, so mixed waves are cleared by chaining keys.

Each level (3000 world units) raises the speed, shortens the gap between waves and, every few levels, allows bigger waves. The waves are a table in `hyway/waves.hyway`. Every step and cap is an option (`maxSpeed`, `maxWaveSize`, `minSpawnGap`, ...); the pages read `?maxSpeed=24&maxWaveSize=2`.

Its art is drawn and posed in its hyway files:

- `hyway/pictures.hyway` – every figure as a strip of frames, made of parts they share (`brute body`, `pod`), and the land. A sprite sheet drawn elsewhere can take a figure's place in `ui/svg/` once the figure is taken out of this file.
- `## Pictures` in `hyway/page.hyway` – how large each figure is drawn, how many frames its strip in `ui/svg/` holds, and which of them make each pose. `player pose` beside it says which pose the player is in.
- `## Board` there – the background layers, back to front, each a seamless tile with how fast it scrolls, then the figures.

`npm run hyway -- build runner` then writes the page and the pictures.

## Match tile group

Swap neighbouring tiles to line up a group of one kind. Drag a tile onto its neighbour, tap two neighbours, or move with the arrow keys (or WASD) and press Space or Enter to pick a tile, then an arrow to swap it.

- **Match size** is 3 by default and goes up to 6. A line of at least that many clears, longer lines and crossing lines clear together, and each cleared tile scores 10 points times the chain (refills that line up again score double, then triple, ...).
- **Sides**: new tiles come in from the top by default, or from any mix of top, bottom, left and right. Each cell belongs to its nearest configured side (ties go to top, bottom, left, right in that order), and tiles drift away from their side. With more than one side the board outlines the regions and colours each lane's edge; a horizontal plus a vertical side splits the board along a zig-zag staircase.
- **Incoming tiles**: the logic keeps each lane's next tile, and the board can show them just outside its edge.
- **Box matches** (off by default): a solid box of one kind also clears. Its size follows the match size: 2×2 for 3, 2×3 for 4, 3×3 for 5, 3×4 for 6, in either orientation.
- **Exploding boxes** (needs box matches): a matched box also clears every tile within the **blast radius** of it, counting diagonal steps, so the blast is a square ring around the box. The radius goes from 1 to half the board's longest side, and the explosion cascades outwards ring by ring.
- The game ends when the move limit (30 by default, or none) runs out or no swap can line anything up.

The settings form beside the board changes all of this and keeps it in the page's query string (`?width=10&height=6&matchSize=4&sides=top,left&moveLimit=none&showNextTiles=0&boxMatches=1&explodingBoxes=1&blastRadius=2`).

The game works a swap out at once, and the page plays its events one at a time. `## view ($)` in `hyway/page.hyway` is the board as the player has seen it so far, `see` takes each event into it once it has played, and `## Board` says what each tile does meanwhile: idle tiles breathe, cleared tiles swell, glow and spin away, new tiles fall in from their side, a new game deals every tile in from its side, and game over seizes the tiles up from the centre out.

## Ice slide

Slide a piece across the ice with the arrow keys, WASD or a swipe. It keeps going until a rock or the edge of the board stops it, collecting every gem it passes. Collect every gem in as few slides as you can.

- **Levels** are generated from a seed: rocks at random, the piece on the ice, and gems only on cells that a run of random slides from the start passed. Replaying those slides collects every gem, so every level can be solved.
- **Par** is the fewest slides that solve the level, found by a breadth-first search over (cell, gems collected). Ties go to up, down, left, right in that order, so both languages give the same solution.
- **Hint** shows the first slide of a shortest solution from where the piece is now; **restart** puts the piece and the gems back; **new level** draws another.
- Options: `width` and `height` (4 to 16, default 8), `rocks` (at most half the board, default 10) and `gems` (1 to 12, default 5).

## Queue sort

Pour balls between queues until each queue holds one kind. Click or tap a queue to pick up its top run, then the queue to pour it into; the run pours whole, onto an empty queue or the same kind, and only if all of it fits.

- **Options**: queue size (2 to 8, default 4), kinds (2 to 12, default 6, one full queue each) and empty queues (1 to 4, default 2). The form under the board deals a new game.
- **Deals** are shuffled until no queue starts complete and the solver can sort them. With one empty queue and many kinds that can fail 50 times in a row, and the last deal stands.
- **Undo** takes back pours one at a time, **Restart** goes back to the deal, **Hint** outlines the next pour of a solution, and **Solve** plays the rest of the game.
- **Solver**: a depth-first search over arrangements (queues in any order count as one), trying pours onto matching items before pours into an empty queue, and giving up after 50,000 arrangements. Its answer is the same in TypeScript and Rust, but not always the shortest.
- The game is **stuck** when no pour is possible; undo still works.

## Shepherd

Two herds of critters graze in two pens. Each critter has a size, a hue and some spots, and each herd has a look of its own. A critter wanders up each round: send it to the left pen, the right pen, or away as a stray (buttons, the Left, Down and Right arrow keys, A, S and D, or a swipe that way).

- A right answer scores a point. So does the shepherd's: after you choose, the shepherd shows its own guess.
- The shepherd grows an isolation forest on the penned critters plus the newcomer (`getIsolationForest` / `IsolationForest::new` from hyway), and calls the newcomer a stray when its anomaly score reaches 0.58. Otherwise a random forest grown on the penned critters (`getRandomForest` / `RandomForest::new`) picks the pen.
- A herd critter joins its pen once sorted, so the shepherd learns as the game goes on; a stray leaves.
- After 10 rounds you win with more right answers than the shepherd, lose with fewer, or tie.

## Inner circle

Steer a ball in a round arena, collect the spots and dodge the coloured balls. Hold the arrow keys or W A S D, or hold a mouse button or a finger where the ball should go. It is the first game that was written in hyway from the start: nothing of it but its manifests was ever written by hand.

- **Spots** lie in the arena one at a time. A new one is worth 10 and loses 1 every half second, down to 1. A collected one leaves a spreading ring, and the points it gave rise from it.
- **Balls** bounce off the wall and off each other. A new game has 2, and every third spot lets another in, a little faster than the one before, up to 10. A new ball stands still and harms nobody for its first second, while it fades in.
- **The player** gathers speed and slows down over a few ticks, and slides along the wall.
- `?startingBalls=5&maxBalls=8` starts games with other numbers of balls.
- Places are vectors in a view of 1000 by 1000, and the clock is steady at 60 ticks a second.
