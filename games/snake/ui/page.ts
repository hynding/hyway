import { getDirectionDegrees, getGridPoints, getRequiredItem } from "hyway/core";
import type { BoardScene, BoardSprite, GamePage, PageOverlay } from "hyway/web";
import type { Engine, Snapshot } from "./engine.ts";

/** What covers the board, by the status. */
function getOverlay(snapshot: Snapshot): PageOverlay | null {
  switch (snapshot.status) {
    case "ready":
      return { url: "../svg/icon-play.svg", text: "Press an arrow key to start" };
    case "paused":
      return { url: "../svg/icon-pause.svg", text: "Paused" };
    case "won":
      return { url: "../svg/icon-trophy.svg", text: "You win!" };
    case "lost":
      return { url: "../svg/icon-skull.svg", text: "Game over" };
    case "playing":
      return null;
  }
}

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: Snapshot): BoardScene {
  const sprites: BoardSprite[] = [];
  const size = { width: snapshot.width, height: snapshot.height };
  for (const cell of getGridPoints(size)) {
    const shade = cell.x + cell.y;
    if (shade % 2 === 0) sprites.push({ url: "../svg/cell-light.svg", at: cell });
    if (shade % 2 === 1) sprites.push({ url: "../svg/cell-dark.svg", at: cell });
  }
  if (snapshot.food !== null) sprites.push({ url: "../svg/food.svg", at: snapshot.food });
  sprites.push({
    url: "../svg/snake-head.svg",
    at: getRequiredItem(snapshot.snake, 0),
    turn: getDirectionDegrees(snapshot.direction),
  });
  for (const part of snapshot.snake.slice(1)) {
    sprites.push({ url: "../svg/snake-body.svg", at: part });
  }
  return { size: { width: snapshot.width, height: snapshot.height }, sprites };
}

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(engine: Engine): GamePage<Snapshot> {
  return {
    getSnapshot: () => engine.snapshot(),
    getScene,
    getTexts: (snapshot) => ({ score: String(snapshot.score) }),
    getPictures: (snapshot) => ({
      "pause-icon": snapshot.status === "paused" ? "../svg/icon-play.svg" : "../svg/icon-pause.svg",
    }),
    getStatus: (snapshot) => snapshot.status,
    getOverlay,
    buttons: {
      pause: () => {
        engine.togglePause();
      },
      restart: () => {
        engine.restart();
      },
    },
    keys: [
      {
        code: "Space",
        press: () => {
          engine.togglePause();
        },
      },
    ],
    onDirection: (direction) => {
      engine.setDirection(direction);
    },
    clock: {
      getDelay: (snapshot) => (snapshot.status === "playing" ? snapshot.intervalMs : null),
      tick: () => {
        engine.tick();
      },
    },
    onLeave: (snapshot) => {
      if (snapshot.status === "playing") engine.togglePause();
    },
  };
}
