import {
  getPosedFrame,
  getPoseTicks,
  type BoardScene,
  type BoardSprite,
  type GamePage,
  type PageOverlay,
  type PosedPicture,
} from "hyway/web";
import type { Engine, Snapshot } from "./engine.ts";

/** How large each picture is drawn, and which of its frames make each pose. */
const PICTURES = {
  player: {
    url: "../svg/player.svg",
    size: { width: 107, height: 160 },
    frames: 26,
    poses: {
      running: { frames: [0, 1, 2, 3], ticksPerFrame: 6, loop: true },
      jumping: { frames: [4], ticksPerFrame: 1, loop: false },
      falling: { frames: [5], ticksPerFrame: 1, loop: false },
      sliding: { frames: [6, 7], ticksPerFrame: 5, loop: true },
      shooting: { frames: [9, 8], ticksPerFrame: 6, loop: false },
      "shooting in the air": { frames: [10], ticksPerFrame: 1, loop: false },
      kicking: { frames: [11, 12, 12, 11], ticksPerFrame: 4, loop: false },
      "hit hurdle": { frames: [14, 15, 16], ticksPerFrame: 8, loop: false },
      "hit beam": { frames: [17, 18, 19], ticksPerFrame: 10, loop: false },
      "hit drone": { frames: [20, 21, 20, 21, 20, 21, 22], ticksPerFrame: 5, loop: false },
      "hit brute": { frames: [23, 23, 24, 25], ticksPerFrame: 9, loop: false },
    },
  },
  hurdle: {
    url: "../svg/hurdle.svg",
    size: { width: 60, height: 80 },
    frames: 1,
    poses: {},
  },
  beam: {
    url: "../svg/beam.svg",
    size: { width: 140, height: 890 },
    frames: 1,
    poses: {},
  },
  drone: {
    url: "../svg/drone.svg",
    size: { width: 90, height: 200 },
    frames: 3,
    poses: {
      coming: { frames: [0, 1], ticksPerFrame: 4, loop: true },
      defeated: { frames: [2], ticksPerFrame: 1, loop: false },
    },
  },
  brute: {
    url: "../svg/brute.svg",
    size: { width: 100, height: 260 },
    frames: 3,
    poses: {
      coming: { frames: [0, 1], ticksPerFrame: 7, loop: true },
      defeated: { frames: [2], ticksPerFrame: 1, loop: false },
    },
  },
  projectile: {
    url: "../svg/projectile.svg",
    size: { width: 24, height: 12 },
    frames: 1,
    poses: {},
  },
} satisfies Record<string, PosedPicture>;

/** How many world units the view is wide. */
const WIDTH = 2400;

/** How many world units the view is high. */
const HEIGHT = 1000;

/** How far down the view the ground is. */
const GROUND = 850;

/** What ended the run, in words. */
function getEnding(state: Snapshot): string {
  if (state.deathCause === "hurdle") return "tripped over a hurdle";
  if (state.deathCause === "beam") return "ran into a beam";
  if (state.deathCause === "drone") return "zapped by a drone";
  return "caught by a brute";
}

/**
 * What the player is seen doing: sliding hides what the arms do, and a shot in the air has a pose of
 * its own.
 */
function getPlayerPose(state: Snapshot): string {
  if (state.deathCause !== null) return `hit ${state.deathCause}`;
  if (state.attack === "none" || state.movement === "sliding") return state.movement;
  if (state.attack === "shooting" && state.movement !== "running") return "shooting in the air";
  return state.attack;
}

/** How long the player has been seen doing that. */
function getPlayerPoseTicks(state: Snapshot): number {
  if (state.status === "lost") return state.deathTicks;
  return state.attack === "none" ? state.movementTicks : state.attackTicks;
}

/**
 * Whether the player is still going down. The last picture stands for half a second before the game
 * over screen covers it.
 */
function isFallingOver(state: Snapshot): boolean {
  if (state.status !== "lost") return false;
  return state.deathTicks < getPoseTicks(PICTURES.player, getPlayerPose(state)) + 30;
}

/** What covers the board, by the status. */
function getOverlay(snapshot: Snapshot): PageOverlay | null {
  if (isFallingOver(snapshot)) return null;
  const hasGuide = snapshot.status === "ready";
  switch (snapshot.status) {
    case "ready":
      return {
        url: "../svg/icon-play.svg",
        text: "Press an arrow key to run",
        hasGuide,
        detail: "Arrow keys, WASD or swipes · Space pauses",
      };
    case "paused":
      return { url: "../svg/icon-pause.svg", text: "Paused", hasGuide, detail: "Space to resume" };
    case "lost":
      return {
        url: "../svg/icon-skull.svg",
        text: `Game over: ${getEnding(snapshot)}`,
        hasGuide,
        detail: "Enter to run again",
      };
    case "playing":
      return null;
  }
}

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: Snapshot): BoardScene {
  const sprites: BoardSprite[] = [];
  sprites.push({ url: "../svg/sky.svg", at: { x: 0, y: 0 }, size: { width: 2400, height: 1000 } });
  sprites.push({
    url: "../svg/mountains.svg",
    at: { x: 0, y: 350 },
    size: { width: 2400, height: 500 },
    scrolledBy: snapshot.distance * 0.08,
  });
  sprites.push({
    url: "../svg/hills.svg",
    at: { x: 0, y: 560 },
    size: { width: 1800, height: 300 },
    scrolledBy: snapshot.distance * 0.25,
  });
  sprites.push({
    url: "../svg/city.svg",
    at: { x: 0, y: 440 },
    size: { width: 1600, height: 420 },
    scrolledBy: snapshot.distance * 0.5,
  });
  sprites.push({
    url: "../svg/ground.svg",
    at: { x: 0, y: 850 },
    size: { width: 400, height: 150 },
    scrolledBy: snapshot.distance,
  });
  for (const obstacle of snapshot.obstacles) {
    const body = obstacle.body;
    sprites.push({
      url: PICTURES[obstacle.kind].url,
      size: PICTURES[obstacle.kind].size,
      frame: getPosedFrame(
        PICTURES[obstacle.kind],
        obstacle.defeated ? "defeated" : "coming",
        obstacle.ticks,
      ),
      at: { x: body.x + body.width / 2, y: GROUND - body.y },
      isStanding: true,
    });
  }
  for (const projectile of snapshot.projectiles) {
    const shot = projectile.body;
    sprites.push({
      url: PICTURES.projectile.url,
      size: PICTURES.projectile.size,
      at: { x: shot.x + shot.width / 2, y: GROUND - shot.y },
      isStanding: true,
    });
  }
  sprites.push({
    url: PICTURES.player.url,
    size: PICTURES.player.size,
    frame: getPosedFrame(PICTURES.player, getPlayerPose(snapshot), getPlayerPoseTicks(snapshot)),
    at: {
      x: snapshot.playerBody.x + snapshot.playerBody.width / 2,
      y: GROUND - snapshot.playerBody.y,
    },
    isStanding: true,
  });
  return { size: { width: WIDTH, height: HEIGHT }, sprites };
}

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(engine: Engine): GamePage<Snapshot> {
  return {
    getSnapshot: () => engine.snapshot(),
    getScene,
    getTexts: (snapshot) => ({ score: String(snapshot.score), level: String(snapshot.level + 1) }),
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
      {
        code: "KeyP",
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
    onDirection: (direction) => {
      switch (direction) {
        case "up":
          engine.act("jump");
          break;
        case "down":
          engine.act("slide");
          break;
        case "right":
          engine.act("shoot");
          break;
        case "left":
          engine.act("kick");
          break;
      }
    },
    clock: {
      stepMs: 1000 / 60,
      isRunning: (snapshot) => snapshot.status === "playing" || isFallingOver(snapshot),
      tick: () => {
        engine.tick();
      },
    },
    onLeave: (snapshot) => {
      if (snapshot.status === "playing") engine.togglePause();
    },
  };
}
