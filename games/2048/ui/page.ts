import { getGridPoints } from "hyway/core";
import type { BoardScene, BoardSprite, GamePage, PageOverlay } from "hyway/web";
import type { Engine, Snapshot } from "./engine.ts";

/** The largest tile with a picture of its own; the ones above it share one. */
const LARGEST_DRAWN_VALUE = 2048;

/** What covers the board, by the status. */
function getOverlay(snapshot: Snapshot, engine: Engine): PageOverlay | null {
  switch (snapshot.status) {
    case "won":
      return {
        url: "../svg/icon-trophy.svg",
        text: "You win!",
        button: {
          label: "Keep playing",
          press: () => {
            engine.continueGame();
          },
        },
      };
    case "lost":
      return { url: "../svg/icon-skull.svg", text: "Game over" };
    case "playing":
      return null;
  }
}

/** How long a picture takes to slide to another cell, however far, in milliseconds. */
const SLIDE_MS = 120;

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: Snapshot): BoardScene {
  const sprites: BoardSprite[] = [];
  const size = { width: snapshot.width, height: snapshot.height };
  for (const cell of getGridPoints(size)) {
    sprites.push({ url: "../svg/cell.svg", at: cell });
  }
  for (const tile of snapshot.tiles) {
    const spot = tile.at;
    if (tile.value <= LARGEST_DRAWN_VALUE) {
      sprites.push({
        url: `../svg/tile-${tile.value}.svg`,
        at: spot,
        id: tile.id,
        isPoppingIn: true,
      });
    } else {
      sprites.push({ url: "../svg/tile-super.svg", at: spot, id: tile.id, isPoppingIn: true });
    }
  }
  return {
    size: { width: snapshot.width, height: snapshot.height },
    sprites,
    getSlideMs: () => SLIDE_MS,
  };
}

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(engine: Engine): GamePage<Snapshot> {
  return {
    getSnapshot: () => engine.snapshot(),
    getScene,
    getTexts: (snapshot) => ({ score: String(snapshot.score), best: String(snapshot.best) }),
    getPictures: () => ({}),
    getStatus: (snapshot) => snapshot.status,
    getOverlay: (snapshot) => getOverlay(snapshot, engine),
    buttons: {
      restart: () => {
        engine.restart();
      },
    },
    keys: [],
    onDirection: (direction) => {
      engine.move(direction);
    },
  };
}
