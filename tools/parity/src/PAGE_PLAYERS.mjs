const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const press = (id) => ({ element: id });
const key = (code) => ({ keys: [code] });
const hold = (...codes) => ({ held: codes });
const set = (setting, value) => ({ setting, value });
const BOARD = { element: "board", isAnywhere: true };

/**
 * What a player does on each game's page, picked from at random (a thing listed twice is picked
 * twice as often), and the milliseconds between two of them: past any motion a turn starts.
 */
export const PAGE_PLAYERS = {
  2048: {
    plays: [...ARROWS, ...ARROWS, ...ARROWS].map(key).concat(press("overlay-button")),
    wait: 400,
  },
  snake: {
    plays: [...ARROWS, ...ARROWS].map(key).concat(press("restart"), press("pause"), key("Space")),
    wait: 400,
  },
  runner: { plays: [...ARROWS, ...ARROWS, "Space", "Enter", "Enter"].map(key), wait: 400 },
  "match-tile-group": {
    // Space picks a tile up and an arrow then swaps it.
    plays: [
      ...[...ARROWS, ...ARROWS].map(key),
      ...[...ARROWS, ...ARROWS].map((arrow) => ({ keys: ["Space", arrow] })),
      ...[BOARD, BOARD, press("overlay-button"), set("tileKinds", "4")],
    ],
    wait: 1500,
  },
  "ice-slide": {
    plays: [...ARROWS, ...ARROWS]
      .map(key)
      .concat(["hint", "restart", "new-level", "overlay-button"].map(press)),
    wait: 800,
  },
  "queue-sort": {
    plays: [
      ...Array(12).fill(BOARD),
      ...["undo", "restart", "hint", "solve"].map(press),
      set("kinds", "3"),
    ],
    wait: 1000,
  },
  shepherd: {
    plays: ["ArrowLeft", "ArrowDown", "ArrowRight"].map(key).concat(press("overlay-button")),
    wait: 400,
  },
  "inner-circle": {
    plays: [
      ...ARROWS.map((arrow) => hold(arrow)),
      hold("ArrowUp", "ArrowRight"),
      ...Array(5).fill(BOARD),
      ...["Space", "Enter"].map(key),
      ...["pause", "restart", "overlay-button", "overlay-button"].map(press),
    ],
    wait: 400,
  },
};
