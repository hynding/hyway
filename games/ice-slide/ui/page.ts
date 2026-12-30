import { getGridPoints } from "hyway/core";
import type { BoardScene, BoardSprite, GamePage, PageOverlay } from "hyway/web";
import type { Direction } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** What the hint button says. */
function getHintAnswer(direction: Direction | null): string {
  if (direction === null) return "No solution from here: restart";
  return `Try ${direction}`;
}

/** The slides so far, in words. */
function getSlidesTaken(state: Snapshot): string {
  if (state.moves === 1) return "1 slide";
  return `${state.moves} slides`;
}

/** How the solved level compares with its par. */
function getResult(state: Snapshot): string {
  if (state.par === null) return `Solved in ${getSlidesTaken(state)}`;
  if (state.moves <= state.par) return `Solved in ${getSlidesTaken(state)}, right on par!`;
  return `Solved in ${getSlidesTaken(state)}. Par is ${state.par}.`;
}

/** What covers the board, by the status. */
function getOverlay(snapshot: Snapshot, engine: Engine): PageOverlay | null {
  switch (snapshot.status) {
    case "won":
      return {
        url: "../svg/icon-trophy.svg",
        text: getResult(snapshot),
        button: {
          label: "Next level",
          press: () => {
            engine.newLevel();
          },
        },
      };
    case "playing":
      return null;
  }
}

/** How long a picture takes to slide over one cell, in milliseconds. */
const SLIDE_MS = 45;

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: Snapshot): BoardScene {
  const sprites: BoardSprite[] = [];
  const size = { width: snapshot.width, height: snapshot.height };
  for (const cell of getGridPoints(size)) {
    sprites.push({ url: "../svg/ice.svg", at: cell });
  }
  for (const rock of snapshot.rocks) {
    sprites.push({ url: "../svg/rock.svg", at: rock });
  }
  for (const gem of snapshot.gems) {
    sprites.push({ url: "../svg/gem.svg", at: gem, isFadingOut: true });
  }
  sprites.push({ url: "../svg/piece.svg", at: snapshot.piece, id: "piece" });
  return {
    size: { width: snapshot.width, height: snapshot.height },
    sprites,
    getSlideMs: snapshot.moves > 0 ? (cells) => cells * SLIDE_MS : null,
  };
}

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(engine: Engine): GamePage<Snapshot> {
  return {
    getSnapshot: () => engine.snapshot(),
    getScene,
    getTexts: (snapshot) => ({
      slides: String(snapshot.moves),
      par: snapshot.par === null ? "–" : String(snapshot.par),
      "gems-left": String(snapshot.gems.length),
    }),
    getPictures: () => ({}),
    getStatus: (snapshot) => snapshot.status,
    getOverlay: (snapshot) => getOverlay(snapshot, engine),
    buttons: {
      restart: () => {
        engine.restart();
      },
      "new-level": () => {
        engine.newLevel();
      },
    },
    questions: {
      hint: () => getHintAnswer(engine.hint()),
    },
    keys: [],
    onDirection: (direction) => {
      engine.slide(direction);
    },
  };
}
