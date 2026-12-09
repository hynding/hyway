/**
 * 2048 game logic. Pure and UI-agnostic: every function returns a new state
 * and a list of events a renderer can use to drive animations.
 */

export type Direction = "up" | "down" | "left" | "right";
export type Rng = () => number; // returns [0, 1)

export interface Position {
  row: number;
  col: number;
}

export interface Tile {
  /** Stable across moves so a UI can animate the same element. */
  id: number;
  value: number;
  row: number;
  col: number;
}

export type GameStatus = "playing" | "won" | "lost";

export interface GameState {
  size: number;
  tiles: Tile[];
  score: number;
  best: number;
  status: GameStatus;
  /** True once the target was reached and the player chose to continue. */
  keepPlaying: boolean;
  nextId: number;
}

export interface Options {
  size?: number;
  target?: number;
  /** Probability that a spawned tile is a 4 instead of a 2. */
  fourChance?: number;
  /** Tiles every game starts with. Default 2. */
  startTiles?: number;
  /** Additional start tiles on top of `startTiles`. Default 0. */
  extraStartTiles?: number;
  /**
   * If false (default) the total is exactly `startTiles + extraStartTiles`.
   * If true, the extra count is random: between 0 and `extraStartTiles`.
   */
  randomStartTiles?: boolean;
}

export type GameEvent =
  | { type: "move"; id: number; from: Position; to: Position }
  | { type: "merge"; ids: [number, number]; into: number; at: Position; value: number }
  | { type: "spawn"; id: number; at: Position; value: number };

export interface MoveResult {
  state: GameState;
  moved: boolean;
  scoreGained: number;
  events: GameEvent[];
}

const DEFAULTS = { size: 4, target: 2048, fourChance: 0.1, startTiles: 2, extraStartTiles: 0 };

/** Deterministic seedable RNG (mulberry32) for tests and replays. */
export function createRng(seed: number): Rng {
  // Keep the state as an unsigned 32-bit integer.
  let a = seed >>> 0;
  // Each call returns the next pseudo-random number in [0, 1).
  return () => {
    // Advance the state by a fixed odd increment, wrapping at 2^32.
    a = (a + 0x6d2b79f5) >>> 0;
    // Work on a copy so the stored state stays untouched.
    let t = a;
    // First mixing round: xor-shift, then multiply (forcing the multiplier odd).
    t = Math.imul(t ^ (t >>> 15), t | 1);
    // Second mixing round: fold in a second multiply and xor-shift.
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    // Final xor-shift, convert to unsigned, and scale by 2^32 into [0, 1).
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(rng: Rng = Math.random, options: Options = {}, best = 0): MoveResult {
  let state: GameState = {
    size: options.size ?? DEFAULTS.size,
    tiles: [],
    score: 0,
    best,
    status: "playing",
    keepPlaying: false,
    nextId: 1,
  };
  const events: GameEvent[] = [];
  const extra = options.extraStartTiles ?? DEFAULTS.extraStartTiles;
  const extraCount = options.randomStartTiles ? Math.floor(rng() * (extra + 1)) : extra;
  const count = (options.startTiles ?? DEFAULTS.startTiles) + extraCount;
  for (let i = 0; i < count; i++) {
    const spawned = spawnTile(state, rng, options);
    state = spawned.state;
    events.push(...spawned.events);
  }
  return { state: updateStatus(state, options), moved: true, scoreGained: 0, events };
}

/** Row-major grid of tile values; 0 is empty. Handy for rendering/tests. */
export function toGrid(state: GameState): number[][] {
  const grid = Array.from({ length: state.size }, () => Array<number>(state.size).fill(0));
  for (const t of state.tiles) grid[t.row][t.col] = t.value;
  return grid;
}

/** Build a state from a grid of values (0 = empty). */
export function fromGrid(grid: number[][], score = 0, options: Options = {}): GameState {
  const tiles: Tile[] = [];
  let nextId = 1;
  grid.forEach((row, r) =>
    row.forEach((value, c) => {
      if (value > 0) tiles.push({ id: nextId++, value, row: r, col: c });
    }),
  );
  return updateStatus(
    { size: grid.length, tiles, score, best: score, status: "playing", keepPlaying: false, nextId },
    options,
  );
}

export function emptyCells(state: GameState): Position[] {
  const occupied = new Set(state.tiles.map((t) => t.row * state.size + t.col));
  const out: Position[] = [];
  for (let i = 0; i < state.size * state.size; i++) {
    if (!occupied.has(i)) out.push({ row: Math.floor(i / state.size), col: i % state.size });
  }
  return out;
}

export function spawnTile(state: GameState, rng: Rng, options: Options = {}): MoveResult {
  const cells = emptyCells(state);
  if (cells.length === 0) return { state, moved: false, scoreGained: 0, events: [] };
  const at = cells[Math.min(cells.length - 1, Math.floor(rng() * cells.length))];
  const value = rng() < (options.fourChance ?? DEFAULTS.fourChance) ? 4 : 2;
  const tile: Tile = { id: state.nextId, value, row: at.row, col: at.col };
  return {
    state: { ...state, tiles: [...state.tiles, tile], nextId: state.nextId + 1 },
    moved: true,
    scoreGained: 0,
    events: [{ type: "spawn", id: tile.id, at, value }],
  };
}

/** Applies a move without spawning a new tile. */
export function slide(state: GameState, direction: Direction): MoveResult {
  const n = state.size;
  // Maps (line, position along line) to board coordinates, leading edge first.
  const coord = (line: number, pos: number): Position => {
    switch (direction) {
      case "left": return { row: line, col: pos };
      case "right": return { row: line, col: n - 1 - pos };
      case "up": return { row: pos, col: line };
      case "down": return { row: n - 1 - pos, col: line };
    }
  };
  const byCell = new Map<number, Tile>(state.tiles.map((t) => [t.row * n + t.col, t]));
  const tiles: Tile[] = [];
  const events: GameEvent[] = [];
  let scoreGained = 0;
  let moved = false;
  let nextId = state.nextId;

  for (let line = 0; line < n; line++) {
    const queue: Tile[] = [];
    for (let pos = 0; pos < n; pos++) {
      const p = coord(line, pos);
      const t = byCell.get(p.row * n + p.col);
      if (t) queue.push(t);
    }
    let target = 0;
    for (let i = 0; i < queue.length; i++, target++) {
      const a = queue[i];
      const dest = coord(line, target);
      const b = queue[i + 1];
      if (b && b.value === a.value) {
        const value = a.value * 2;
        const merged: Tile = { id: nextId++, value, row: dest.row, col: dest.col };
        tiles.push(merged);
        scoreGained += value;
        events.push({ type: "move", id: a.id, from: { row: a.row, col: a.col }, to: dest });
        events.push({ type: "move", id: b.id, from: { row: b.row, col: b.col }, to: dest });
        events.push({ type: "merge", ids: [a.id, b.id], into: merged.id, at: dest, value });
        moved = true;
        i++;
      } else {
        tiles.push({ ...a, row: dest.row, col: dest.col });
        if (a.row !== dest.row || a.col !== dest.col) {
          moved = true;
          events.push({ type: "move", id: a.id, from: { row: a.row, col: a.col }, to: dest });
        }
      }
    }
  }
  if (!moved) return { state, moved: false, scoreGained: 0, events: [] };
  const score = state.score + scoreGained;
  return {
    state: { ...state, tiles, score, best: Math.max(state.best, score), nextId },
    moved: true,
    scoreGained,
    events,
  };
}

/** Full turn: slide, spawn a tile if anything changed, then update status. */
export function move(state: GameState, direction: Direction, rng: Rng = Math.random, options: Options = {}): MoveResult {
  if (state.status === "lost" || (state.status === "won" && !state.keepPlaying)) {
    return { state, moved: false, scoreGained: 0, events: [] };
  }
  const slid = slide(state, direction);
  if (!slid.moved) return slid;
  const spawned = spawnTile(slid.state, rng, options);
  return {
    state: updateStatus(spawned.state, options),
    moved: true,
    scoreGained: slid.scoreGained,
    events: [...slid.events, ...spawned.events],
  };
}

export function canMove(state: GameState): boolean {
  if (emptyCells(state).length > 0) return true;
  const grid = toGrid(state);
  const n = state.size;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (c + 1 < n && grid[r][c] === grid[r][c + 1]) return true;
      if (r + 1 < n && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

/** Player chooses to keep playing after reaching the target. */
export function continueGame(state: GameState): GameState {
  return state.status === "won" ? { ...state, status: "playing", keepPlaying: true } : state;
}

function updateStatus(state: GameState, options: Options): GameState {
  const target = options.target ?? DEFAULTS.target;
  let status: GameStatus = "playing";
  if (!state.keepPlaying && state.tiles.some((t) => t.value >= target)) status = "won";
  else if (!canMove(state)) status = "lost";
  return status === state.status ? state : { ...state, status };
}
