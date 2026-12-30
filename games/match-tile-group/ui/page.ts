import {
  getEuclideanDistance,
  getGridItem,
  getGridPoints,
  getMean,
  getReplacedGridItems,
  getRequiredItem,
  getSteppedPoint,
  getSwappedGridItems,
  isGridNeighbour,
  isPointInGrid,
  isSameGridPoint,
} from "hyway/core";
import type { Direction, GridPoint } from "hyway/core";
import type { BoardScene, BoardSprite, GamePage, PageOverlay, SettingsForm } from "hyway/web";
import {
  DEFAULT_OPTIONS,
  getBoxSize,
  getMaxBlastRadius,
  type Drop,
  type Explosion,
  type GameEvent,
  type Options,
  type Side,
  type TilePair,
} from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** What the player may choose that the game knows nothing of. */
interface ViewOptions {
  readonly showNextTiles: boolean;
}

const DEFAULT_VIEW_OPTIONS: ViewOptions = {
  showNextTiles: true,
};

/** What the page is playing out: one event at a time, or a new game as it is dealt. */
interface Playing {
  /** What plays now: one event, or none. */
  readonly events: readonly GameEvent[];
  /** What plays after it. */
  readonly waiting: readonly GameEvent[];
  readonly dealing: boolean;
  readonly isPlaying: boolean;
}

/** The game as the page shows it, with what the page knows beside it. */
interface View extends Snapshot, Playing, ViewOptions {
  readonly engine: Engine;
  readonly tilesSeen: readonly number[][];
  /** The next tile of each lane. */
  readonly nextSeen: readonly number[];
  readonly scoreSeen: number;
  /** Whether the game is over for the player too. */
  readonly frozen: boolean;
  readonly selected: GridPoint | null;
  readonly cursor: GridPoint | null;
}

/** Puts what a function makes of the page's state in its place. */
type Change = (getNext: (snapshot: View) => View) => void;

/** Plays the first of `events`, with the others waiting for it. */
const getPlaying = (events: readonly GameEvent[]): Playing => ({
  events: events.slice(0, 1),
  waiting: events.slice(1),
  dealing: false,
  isPlaying: events.length > 0,
});

/** Takes in what has played out, and plays what waited for it. */
const playNext = (state: View): View => ({ ...see(state), ...getPlaying(state.waiting) });

/** A game that has just started, with its tiles still to fall in. */
function newView(engine: Engine, options: ViewOptions): View {
  const snapshot = engine.snapshot();
  return {
    ...snapshot,
    engine,
    events: [],
    waiting: [],
    dealing: true,
    isPlaying: true,
    showNextTiles: options.showNextTiles,
    tilesSeen: snapshot.tiles,
    nextSeen: snapshot.incoming.map((waiting) => waiting.tile),
    scoreSeen: snapshot.score,
    frozen: false,
    selected: null,
    cursor: null,
  };
}

/**
 * Swaps two neighbouring tiles. A swap that lines up a match clears it, refills from the sides
 * and clears any chains that follow, then counts as a move. Any other swap (or one after the
 * game is over) is rejected and changes nothing.
 */
function swap(state: View, pair: TilePair): View {
  if (state.isPlaying) return state;
  const events = state.engine.swap(pair);
  return { ...state, ...state.engine.snapshot(), ...getPlaying(events) };
}

function restart(state: View): View {
  state.engine.restart();
  return newView(state.engine, state);
}

/** Takes in an event once it has played out. */
function see(state: View): View {
  let snapshot = state;
  for (const pair of snapshot.events.flatMap((event) =>
    event.type === "swap" ? [event.pair] : [],
  )) {
    snapshot = {
      ...snapshot,
      tilesSeen: getSwappedGridItems(snapshot.tilesSeen, pair.one, pair.other),
    };
  }
  for (const points of snapshot.events.flatMap((event) =>
    event.type === "clear" ? [event.points] : [],
  )) {
    snapshot = { ...snapshot, scoreSeen: snapshot.scoreSeen + points };
  }
  const landed = getFalls(snapshot);
  if (landed.length !== 0) {
    const spots = landed.map((fall) => fall.to);
    const fallen = landed.map((fall) => fall.tile);
    snapshot = { ...snapshot, tilesSeen: getReplacedGridItems(snapshot.tilesSeen, spots, fallen) };
    snapshot = { ...snapshot, nextSeen: getNextShown(snapshot) };
  }
  const reasons = snapshot.events.flatMap((event) => (event.type === "over" ? [event.reason] : []));
  if (reasons.length !== 0) snapshot = { ...snapshot, frozen: true };
  return snapshot;
}

/** Picks a tile, lets go of it, or swaps it with its neighbour. */
function tap(state: View, spot: GridPoint): View {
  let snapshot = state;
  snapshot = { ...snapshot, cursor: null };
  snapshot = pick(snapshot, spot);
  return snapshot;
}

function pick(state: View, spot: GridPoint): View {
  let snapshot = state;
  const picked = snapshot.selected;
  snapshot = { ...snapshot, selected: null };
  if (picked !== null) {
    if (isSameGridPoint(picked, spot)) return snapshot;
    if (isGridNeighbour(picked, spot)) {
      const pair = { one: picked, other: spot };
      snapshot = swap(snapshot, pair);
      return snapshot;
    }
  }
  snapshot = { ...snapshot, selected: spot };
  return snapshot;
}

/** Swaps a tile with the one that way. */
function pull(state: View, spot: GridPoint, direction: Direction): View {
  let snapshot = state;
  snapshot = { ...snapshot, selected: null };
  const beside = getSteppedPoint(spot, direction);
  const pair = { one: spot, other: beside };
  if (isOnBoard(snapshot, beside)) snapshot = swap(snapshot, pair);
  return snapshot;
}

/** Moves the cursor, or the tile that is picked. */
function steer(state: View, direction: Direction): View {
  let snapshot = state;
  const picked = snapshot.selected;
  const start = snapshot.cursor;
  if (picked !== null) {
    snapshot = pull(snapshot, picked, direction);
  } else if (start === null) {
    snapshot = { ...snapshot, cursor: getCorner() };
  } else {
    const beside = getSteppedPoint(start, direction);
    if (isOnBoard(snapshot, beside)) snapshot = { ...snapshot, cursor: beside };
  }
  return snapshot;
}

function press(state: View): View {
  let snapshot = state;
  const spot = snapshot.cursor;
  if (snapshot.frozen) {
    snapshot = restart(snapshot);
  } else if (spot === null) {
    snapshot = { ...snapshot, cursor: getCorner() };
  } else {
    snapshot = pick(snapshot, spot);
  }
  return snapshot;
}

function cancel(state: View): View {
  return { ...state, selected: null };
}

function getMovesShown(state: View): string {
  if (state.movesLeft !== null) return `${state.movesLeft}`;
  return "∞";
}

/** How a box is called, such as 2×3. */
function getBoxName(matchSize: number): string {
  const box = getBoxSize(matchSize);
  return `${box.width}×${box.height}`;
}

function getCorner(): GridPoint {
  return { x: 0, y: 0 };
}

function isOnBoard(state: View, spot: GridPoint): boolean {
  return isPointInGrid(spot, state.width, state.height);
}

function getBoardSpots(state: View): readonly GridPoint[] {
  const size = { width: state.width, height: state.height };
  return getGridPoints(size);
}

/** The side whose new tiles reach a cell. */
function getSideAt(state: View, spot: GridPoint): Side {
  return getGridItem(state.cellSides, spot);
}

/** Whether tiles come in from more than one side. */
function isMixed(state: View): boolean {
  return getBoardSpots(state).some(
    (spot) => getSideAt(state, spot) !== getSideAt(state, getCorner()),
  );
}

/** Whether a cell and the one a step away are refilled from different sides. */
function isBordered(state: View, spot: GridPoint, direction: Direction): boolean {
  const beside = getSteppedPoint(spot, direction);
  if (!isOnBoard(state, beside)) return false;
  return getSideAt(state, beside) !== getSideAt(state, spot);
}

function getSideColour(side: Side): string {
  if (side === "top") return "#ffb224";
  if (side === "bottom") return "#3dd6f5";
  if (side === "left") return "#ff5fae";
  return "#a6e34d";
}

/** How far the picture of the top edge is turned to stand on a side. */
function getSideTurn(side: Side): number {
  if (side === "top") return 0;
  if (side === "bottom") return 180;
  if (side === "left") return 270;
  return 90;
}

/** Steps from a cell to its side. */
function getDepth(state: View, spot: GridPoint): number {
  const side = getSideAt(state, spot);
  if (side === "top") return spot.y;
  if (side === "bottom") return state.height - 1 - spot.y;
  if (side === "left") return spot.x;
  return state.width - 1 - spot.x;
}

/** The column or row a cell is refilled along. */
function getLine(state: View, spot: GridPoint): number {
  const side = getSideAt(state, spot);
  if (side === "top" || side === "bottom") return spot.x;
  return spot.y;
}

/** Where a dealt tile falls from, two cells beyond its side. */
function getDealStart(state: View, spot: GridPoint): GridPoint {
  const side = getSideAt(state, spot);
  if (side === "top") return { ...spot, y: -2 };
  if (side === "bottom") return { ...spot, y: state.height + 1 };
  if (side === "left") return { ...spot, x: -2 };
  return { ...spot, x: state.width + 1 };
}

/** How long a dealt tile waits: the far end of each lane lands first, and the lanes ripple in. */
function getDealWait(state: View, spot: GridPoint): number {
  const side = getSideAt(state, spot);
  const line = getLine(state, spot);
  const lane = getBoardSpots(state).filter(
    (cell) => getSideAt(state, cell) === side && getLine(state, cell) === line,
  );
  const behind = lane.length - 1 - getDepth(state, spot);
  return behind * 70 + line * 35;
}

function getCoordinates(spot: GridPoint): readonly number[] {
  const down = [spot.y];
  return [spot.x, ...down];
}

/** How far a cell is from the middle of the board. */
function getMiddleDistance(state: View, spot: GridPoint): number {
  const middle = { x: state.width / 2 - 0.5, y: state.height / 2 - 0.5 };
  return getEuclideanDistance(getCoordinates(spot), getCoordinates(middle));
}

/** How long a tile waits to freeze once the game is over: from the middle outward. */
function getFreezeWait(state: View, spot: GridPoint): number {
  return (900 * getMiddleDistance(state, spot)) / getMiddleDistance(state, getCorner());
}

/** The tiles that fall now. */
function getFalls(state: View): readonly Drop[] {
  const all = state.events.flatMap((event) => (event.type === "drop" ? [event.drops] : []));
  return all.flat();
}

/** The tiles that blow up now. */
function getBlasts(state: View): readonly Explosion[] {
  const all = state.events.flatMap((event) => (event.type === "clear" ? [event.exploded] : []));
  return all.flat();
}

/** The cells whose tiles clear now. */
function getCleared(state: View): readonly GridPoint[] {
  const all = state.events.flatMap((event) => (event.type === "clear" ? [event.cells] : []));
  return all.flat();
}

/** The next tile of each lane, once those that fall now have left. */
function getNextShown(state: View): readonly number[] {
  const all = state.events.flatMap((event) => (event.type === "drop" ? [event.incoming] : []));
  if (all.length === 0) return state.nextSeen;
  return getRequiredItem(all, 0);
}

/** The cell a tile changes places with, or nothing for one that does not. */
function getPartner(pairs: readonly TilePair[], spot: GridPoint): GridPoint | null {
  if (pairs.length === 0) return null;
  const pair = getRequiredItem(pairs, 0);
  if (isSameGridPoint(pair.one, spot)) return pair.other;
  if (isSameGridPoint(pair.other, spot)) return pair.one;
  return null;
}

/** The tile that falls to a cell, or nothing. */
function getFallTo(falling: readonly Drop[], spot: GridPoint): Drop | null {
  const landing = falling.filter((fall) => isSameGridPoint(fall.to, spot));
  if (landing.length === 0) return null;
  return getRequiredItem(landing, 0);
}

/** The tile that blows up at a cell, or nothing. */
function getBlastAt(blown: readonly Explosion[], spot: GridPoint): Explosion | null {
  const there = blown.filter((blast) => isSameGridPoint(blast.cell, spot));
  if (there.length === 0) return null;
  return getRequiredItem(there, 0);
}

/** How long the tiles a ring away from a box wait to blow up. */
function getBlastWait(ring: number): number {
  return ring * 45 + 75;
}

function getPointsText(points: number, chain: number): string {
  if (chain === 1) return `+${points}`;
  return `+${points} ×${chain}`;
}

/** What covers the board, by the over reason. */
function getOverlay(snapshot: View, change: Change): PageOverlay | null {
  if (snapshot.isPlaying) return null;
  switch (snapshot.overReason) {
    case "movesSpent":
      return {
        text: "Out of moves",
        detail: `Final score ${snapshot.score}`,
        button: {
          label: "Play again",
          press: () => {
            change(restart);
          },
        },
      };
    case "stuck":
      return {
        text: "No matches left",
        detail: `Final score ${snapshot.score}`,
        button: {
          label: "Play again",
          press: () => {
            change(restart);
          },
        },
      };
    case null:
      return null;
  }
}

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: View, change: Change): BoardScene {
  const sprites: BoardSprite[] = [];
  const falling = getFalls(snapshot);
  const blown = getBlasts(snapshot);
  const bursting = getCleared(snapshot);
  const freezing = snapshot.events.flatMap((event) =>
    event.type === "over" ? [event.reason] : [],
  );
  const swapped = snapshot.events.flatMap((event) => (event.type === "swap" ? [event.pair] : []));
  const refused = snapshot.events.flatMap((event) => (event.type === "reject" ? [event.pair] : []));
  const isSeveral = isMixed(snapshot);
  const spots = getBoardSpots(snapshot);
  const next = getNextShown(snapshot);
  sprites.push({
    url: "../svg/panel.svg",
    at: { x: -0.12, y: -0.12 },
    size: { width: snapshot.width + 0.24, height: snapshot.height + 0.24 },
    blanks: { wide: snapshot.width + 0.24, high: snapshot.height + 0.24 },
  });
  for (const spot of spots) {
    sprites.push({
      url: "../svg/cell.svg",
      at: spot,
      press: () => {
        change((snapshot) => tap(snapshot, spot));
      },
      swipe: (direction) => {
        change((snapshot) => pull(snapshot, spot, direction));
      },
    });
  }
  if (isSeveral) {
    for (const spot of spots) {
      if (getDepth(snapshot, spot) === 0) {
        const side = getSideAt(snapshot, spot);
        sprites.push({
          url: "../svg/edge.svg",
          at: spot,
          size: 1.36,
          isInCell: true,
          turn: getSideTurn(side),
          blanks: { colour: getSideColour(side) },
        });
      }
    }
  }
  if (snapshot.showNextTiles) {
    for (let place = 0; place < snapshot.incoming.length; place++) {
      const waiting = getRequiredItem(snapshot.incoming, place);
      const mouth = waiting.cell;
      const isTaken = falling.some((fall) => isSameGridPoint(fall.from, mouth));
      sprites.push({
        url: `../svg/tile-${getRequiredItem(next, place)}.svg`,
        at: mouth,
        size: 0.72,
        isInCell: true,
        opacity: 0.6,
        motions: [
          (snapshot.dealing || isTaken) && { kind: "fadingIn" },
          freezing.length !== 0 && { kind: "freezing", after: 900 },
          snapshot.frozen && { kind: "freezing" },
        ],
      });
    }
  }
  for (const spot of spots) {
    const fall = getFallTo(falling, spot);
    if (fall !== null) {
      sprites.push({
        url: `../svg/tile-${fall.tile}.svg`,
        at: spot,
        size: 0.86,
        isInCell: true,
        motions: [{ kind: "falling", from: fall.from }],
      });
    } else {
      const blast = getBlastAt(blown, spot);
      const other = getPartner(swapped, spot);
      const refusal = getPartner(refused, spot);
      sprites.push({
        url: `../svg/tile-${getGridItem(snapshot.tilesSeen, spot)}.svg`,
        at: spot,
        size: 0.86,
        isInCell: true,
        motions: [
          snapshot.dealing && {
            kind: "falling",
            from: getDealStart(snapshot, spot),
            after: getDealWait(snapshot, spot),
          },
          other !== null && { kind: "sliding", to: other },
          refusal !== null && { kind: "nudging", to: refusal },
          blast !== null && { kind: "blowingUp", after: getBlastWait(blast.ring) },
          bursting.some((each) => isSameGridPoint(each, spot)) && { kind: "bursting" },
          freezing.length !== 0 && { kind: "freezing", after: getFreezeWait(snapshot, spot) },
          snapshot.frozen && { kind: "freezing" },
          { kind: "breathing" },
        ],
      });
    }
  }
  for (const blast of blown) {
    sprites.push({
      url: "../svg/shock.svg",
      at: blast.cell,
      size: 1.5,
      isInCell: true,
      motions: [{ kind: "rippling", after: getBlastWait(blast.ring) }],
    });
  }
  if (isSeveral) {
    for (const spot of spots) {
      if (isBordered(snapshot, spot, "right")) {
        sprites.push({
          url: "../svg/border.svg",
          at: { x: spot.x + 1, y: spot.y + 0.5 },
          size: 1.2,
          isCentred: true,
        });
      }
      if (isBordered(snapshot, spot, "down")) {
        sprites.push({
          url: "../svg/border.svg",
          at: { x: spot.x + 0.5, y: spot.y + 1 },
          size: 1.2,
          isCentred: true,
          turn: 90,
        });
      }
    }
  }
  if (snapshot.cursor !== null) sprites.push({ url: "../svg/cursor.svg", at: snapshot.cursor });
  if (snapshot.selected !== null) {
    sprites.push({ url: "../svg/selected.svg", at: snapshot.selected });
  }
  const clearing = snapshot.events.find((event) => event.type === "clear") ?? null;
  if (clearing !== null) {
    const across = bursting.map((cell) => cell.x);
    const down = bursting.map((cell) => cell.y);
    const text = getPointsText(clearing.points, clearing.chain);
    sprites.push({
      url: "../svg/points.svg",
      at: { x: getMean(across) + 0.5, y: getMean(down) + 0.5 },
      size: { width: 4, height: 1 },
      isCentred: true,
      blanks: { text: text },
      motions: [{ kind: "floatingUp" }],
    });
  }
  return {
    size: { width: snapshot.width, height: snapshot.height },
    margin: 1,
    sprites,
    moment: snapshot.events,
  };
}

/** What the form asks for. */
const readSettings = (form: SettingsForm): Options & ViewOptions => ({
  width: form.getNumber("width"),
  height: form.getNumber("height"),
  matchSize: form.getNumber("matchSize"),
  tileKinds: form.getNumber("tileKinds"),
  boxMatches: form.isTicked("boxMatches"),
  explodingBoxes: form.isTicked("explodingBoxes"),
  blastRadius: form.getNumber("blastRadius"),
  sides: form.getTicked("sides", ["top", "bottom", "left", "right"]),
  moveLimit: form.findNumber("moveLimit"),
  showNextTiles: form.isTicked("showNextTiles"),
});

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(createEngine: (options: Options) => Engine): GamePage<View> {
  let view = newView(createEngine(DEFAULT_OPTIONS), DEFAULT_VIEW_OPTIONS);
  const change: Change = (getNext) => {
    view = getNext(view);
  };
  return {
    getSnapshot: () => view,
    getScene: (snapshot) => getScene(snapshot, change),
    isBoardSwiped: true,
    getTexts: (snapshot) => ({ score: String(snapshot.scoreSeen), moves: getMovesShown(snapshot) }),
    getPictures: () => ({}),
    getStatus: (snapshot) => snapshot.status,
    getOverlay: (snapshot) => getOverlay(snapshot, change),
    buttons: {
      restart: () => {
        change(restart);
      },
    },
    settings: {
      apply: (form) => {
        const settings = readSettings(form);
        view = newView(createEngine(settings), settings);
      },
      rows: {
        boxMatches: (form) => {
          const settings = readSettings(form);
          return { label: `Match ${getBoxName(settings.matchSize)} boxes` };
        },
        explodingBoxes: (form) => {
          const settings = readSettings(form);
          return { isShown: settings.boxMatches };
        },
        blastRadius: (form) => {
          const settings = readSettings(form);
          return {
            isShown: settings.explodingBoxes,
            max: getMaxBlastRadius(settings.width, settings.height),
          };
        },
      },
      isInAddress: true,
    },
    keys: [
      {
        code: "Space",
        press: () => {
          change(press);
        },
      },
      {
        code: "Enter",
        press: () => {
          change(press);
        },
      },
      {
        code: "Escape",
        press: () => {
          change(cancel);
        },
      },
    ],
    onDirection: (direction) => {
      change((snapshot) => steer(snapshot, direction));
    },
    steps: {
      isPlaying: (snapshot) => snapshot.isPlaying,
      next: () => {
        change(playNext);
      },
    },
  };
}
