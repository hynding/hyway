const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const press = (id) => ({ element: id });
const key = (code) => ({ key: code });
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
    plays: [...ARROWS, "Space", "Space"].map(key).concat(BOARD, BOARD),
    wait: 1500,
  },
  "ice-slide": {
    plays: [...ARROWS, ...ARROWS]
      .map(key)
      .concat(["hint", "restart", "new-level", "overlay-button"].map(press)),
    wait: 800,
  },
  "queue-sort": {
    plays: [...Array(8).fill(BOARD), ...["undo", "restart", "hint", "solve"].map(press)],
    wait: 1000,
  },
  shepherd: {
    plays: ["ArrowLeft", "ArrowDown", "ArrowRight"].map(key).concat(press("overlay-button")),
    wait: 400,
  },
};
