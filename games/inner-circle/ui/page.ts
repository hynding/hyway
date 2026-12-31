import type { BoardScene, BoardSprite, GamePage, PageOverlay } from "hyway/web";
import {
  ARRIVING_TICKS,
  BALL_RADIUS,
  MOST_WORTH,
  PLAYER_RADIUS,
  SPOT_RADIUS,
  type Ball,
} from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

const WIDTH = 1000;

const HEIGHT = 1000;

/** How many pictures of a ball there are. */
const BALL_COLOURS = 4;

/**
 * How much of a ball shows: it comes in faint, and is there in full once it can harm the player.
 */
function getBallShown(ball: Ball): number {
  if (ball.ticks >= ARRIVING_TICKS) return 1;
  return 0.2 + (0.8 * ball.ticks) / ARRIVING_TICKS;
}

/** How wide the light in the spot is, which goes out as the spot loses its worth. */
function getLightWidth(state: Snapshot): number {
  return (2 * SPOT_RADIUS * state.worth) / MOST_WORTH;
}

/** What covers the board, by the status. */
function getOverlay(snapshot: Snapshot, engine: Engine): PageOverlay | null {
  switch (snapshot.status) {
    case "ready":
      return {
        text: "Steer or point to start",
        detail: "Collect the spots and dodge the coloured balls",
      };
    case "paused":
      return {
        url: "../svg/icon-pause.svg",
        text: "Paused",
        detail: "Press space to go on",
        button: {
          label: "Go on",
          press: () => {
            engine.togglePause();
          },
        },
      };
    case "lost":
      return {
        url: "../svg/icon-skull.svg",
        text: "A ball got you",
        detail: `${snapshot.collected} spots, ${snapshot.score} points`,
        button: {
          label: "Play again",
          press: () => {
            engine.restart();
          },
        },
      };
    case "playing":
      return null;
  }
}

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: Snapshot, engine: Engine): BoardScene {
  const sprites: BoardSprite[] = [];
  sprites.push({ url: "../svg/arena.svg", at: { x: 0, y: 0 }, size: 1000 });
  sprites.push({
    url: "../svg/spot.svg",
    at: { x: snapshot.spot.x, y: snapshot.spot.y },
    size: 2 * SPOT_RADIUS,
    isCentred: true,
  });
  sprites.push({
    url: "../svg/spot-light.svg",
    at: { x: snapshot.spot.x, y: snapshot.spot.y },
    size: getLightWidth(snapshot),
    isCentred: true,
  });
  sprites.push({
    url: "../svg/player.svg",
    at: { x: snapshot.player.x, y: snapshot.player.y },
    size: 2 * PLAYER_RADIUS,
    isCentred: true,
  });
  for (const ball of snapshot.balls) {
    const place = ball.at;
    sprites.push({
      url: `../svg/ball-${ball.id % BALL_COLOURS}.svg`,
      at: { x: place.x, y: place.y },
      size: 2 * BALL_RADIUS,
      isCentred: true,
      opacity: getBallShown(ball),
    });
  }
  if (snapshot.target !== null) {
    sprites.push({
      url: "../svg/target.svg",
      at: { x: snapshot.target.x, y: snapshot.target.y },
      size: 44,
      isCentred: true,
    });
  }
  return {
    size: { width: WIDTH, height: HEIGHT },
    sprites,
    point: (at) => {
      engine.headTo(at);
    },
  };
}

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(engine: Engine): GamePage<Snapshot> {
  return {
    getSnapshot: () => engine.snapshot(),
    getScene: (snapshot) => getScene(snapshot, engine),
    isBoardSwiped: true,
    getTexts: (snapshot) => ({
      score: String(snapshot.score),
      spots: String(snapshot.collected),
      worth: String(snapshot.worth),
    }),
    getPictures: (snapshot) => ({
      "pause-icon": snapshot.status === "paused" ? "../svg/icon-play.svg" : "../svg/icon-pause.svg",
    }),
    getStatus: (snapshot) => snapshot.status,
    getOverlay: (snapshot) => getOverlay(snapshot, engine),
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
      {
        code: "Enter",
        canPress: (snapshot) => snapshot.status === "lost",
        press: () => {
          engine.restart();
        },
      },
    ],
    onHeldArrows: (held) => {
      engine.steer(held);
    },
    clock: {
      stepMs: 1000 / 60,
      isRunning: (snapshot) => snapshot.status === "playing",
      tick: () => {
        engine.tick();
      },
    },
    onLeave: (snapshot) => {
      if (snapshot.status === "playing") engine.togglePause();
    },
  };
}
