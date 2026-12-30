import { getRequiredItem } from "hyway/core";
import type { BoardScene, BoardSprite, GamePage, PageOverlay } from "hyway/web";
import type { GameEvent, Kind } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";

/** What the page keeps from an action or an answer until the next. */
interface Kept {
  readonly events: readonly GameEvent[];
}

/** The game as the page shows it. */
interface View extends Snapshot, Kept {}

/** Puts what an action reported in place of what was kept. */
type Report = (events?: readonly GameEvent[]) => void;

const NOTHING_KEPT: Kept = { events: [] };

/** The field's width in the cells of a pen. */
const WIDTH = 10;

/** The field's height in the cells of a pen. */
const HEIGHT = 5;

/** The critters that stand side by side in a pen. */
const PEN_COLUMNS = 4;

/** Whether what somebody said of a critter was right. */
function getMark(said: Kind, kind: Kind): string {
  return said === kind ? "✓" : "✗";
}

/** Where a critter comes from, in words. */
function getOrigin(kind: Kind): string {
  return kind === "stray" ? "a stray" : `from the ${kind} herd`;
}

/** What the last critter was, and who got it right. It stands until the next one is sorted. */
function getVerdict(state: View): string {
  const report = state.events.find((event) => event.type === "sorted") ?? null;
  if (report === null) return "";
  const kind = report.kind;
  const yours = report.choice;
  const theirs = report.shepherdChoice;
  const score = report.anomalyScore.toFixed(2);
  return `It was ${getOrigin(kind)}. You said ${yours} ${getMark(yours, kind)} · the shepherd said ${theirs} ${getMark(theirs, kind)} (stray score ${score})`;
}

/** The pen on a side of the field, 0 for the left one. */
function getPen(side: number): Kind {
  return side === 0 ? "left" : "right";
}

/** A critter's width as a share of its cell: the size of its look. */
function getCritterWidth(look: readonly number[]): number {
  return 0.45 + 0.55 * getRequiredItem(look, 0);
}

/** The colour of a look, from red round to purple. */
function getHue(look: readonly number[]): number {
  return 300 * getRequiredItem(look, 1);
}

/** How many spots a look has. */
function getSpots(look: readonly number[]): number {
  return Math.round(6 * getRequiredItem(look, 2));
}

/** What covers the board, by the status. */
function getOverlay(snapshot: View, engine: Engine, report: Report): PageOverlay | null {
  switch (snapshot.status) {
    case "won":
      return {
        text: "You out-herded the shepherd!",
        detail: `You ${snapshot.playerScore} · Shepherd ${snapshot.shepherdScore}`,
        button: {
          label: "Play again",
          press: () => {
            engine.restart();
            report();
          },
        },
      };
    case "lost":
      return {
        text: "The shepherd wins this time",
        detail: `You ${snapshot.playerScore} · Shepherd ${snapshot.shepherdScore}`,
        button: {
          label: "Play again",
          press: () => {
            engine.restart();
            report();
          },
        },
      };
    case "tied":
      return {
        text: "A tie with the shepherd",
        detail: `You ${snapshot.playerScore} · Shepherd ${snapshot.shepherdScore}`,
        button: {
          label: "Play again",
          press: () => {
            engine.restart();
            report();
          },
        },
      };
    case "playing":
      return null;
  }
}

/** What the board shows of a snapshot, back to front. */
function getScene(snapshot: View): BoardScene {
  const sprites: BoardSprite[] = [];
  sprites.push({ url: "../svg/meadow.svg", at: { x: 0, y: 0 }, size: { width: 10, height: 5 } });
  sprites.push({ url: "../svg/pen-left.svg", at: { x: 0, y: 0 }, size: { width: 4, height: 5 } });
  sprites.push({ url: "../svg/pen-right.svg", at: { x: 6, y: 0 }, size: { width: 4, height: 5 } });
  for (let side = 0; side < 2; side++) {
    const herd = snapshot.pens.filter((member) => member.kind === getPen(side));
    for (let place = 0; place < herd.length; place++) {
      const member = getRequiredItem(herd, place);
      const look = member.look;
      const column = place % PEN_COLUMNS;
      const row = Math.floor(place / PEN_COLUMNS);
      sprites.push({
        url: `../svg/critter-${getSpots(look)}.svg`,
        at: { x: side * 6 + column + 0.5, y: row + 0.5 },
        size: getCritterWidth(look),
        isCentred: true,
        blanks: { hue: getHue(look) },
      });
    }
  }
  if (snapshot.status === "playing") {
    const look = snapshot.critter.look;
    sprites.push({
      url: "../svg/ring.svg",
      at: { x: 5, y: 2.5 },
      size: getCritterWidth(look) * 1.83 + 0.13,
      isCentred: true,
    });
    sprites.push({
      url: `../svg/critter-${getSpots(look)}.svg`,
      at: { x: 5, y: 2.5 },
      size: getCritterWidth(look) * 1.83,
      isCentred: true,
      blanks: { hue: getHue(look) },
    });
  }
  return { size: { width: WIDTH, height: HEIGHT }, sprites, moment: snapshot.events };
}

/** The game's page over the engine of either language: what it shows, and what a player does. */
export function getPage(engine: Engine): GamePage<View> {
  let kept = NOTHING_KEPT;
  const getView = (): View => ({ ...engine.snapshot(), ...kept });
  const report: Report = (events) => {
    // An action that reports nothing changed nothing, so what is kept still holds.
    if (events === undefined) kept = NOTHING_KEPT;
    else if (events.length > 0) kept = { ...NOTHING_KEPT, events };
  };
  return {
    getSnapshot: getView,
    getScene,
    getTexts: (snapshot) => ({
      round: `${snapshot.round}/${snapshot.rounds}`,
      you: String(snapshot.playerScore),
      shepherd: String(snapshot.shepherdScore),
    }),
    getPictures: () => ({}),
    getStatus: (snapshot) => snapshot.status,
    getMessage: (snapshot) => getVerdict(snapshot),
    getOverlay: (snapshot) => getOverlay(snapshot, engine, report),
    buttons: {
      restart: () => {
        engine.restart();
        report();
      },
      "left-pen": () => {
        report(engine.sort("left"));
      },
      stray: () => {
        report(engine.sort("stray"));
      },
      "right-pen": () => {
        report(engine.sort("right"));
      },
    },
    keys: [],
    onDirection: (direction) => {
      switch (direction) {
        case "left":
          report(engine.sort("left"));
          break;
        case "down":
          report(engine.sort("stray"));
          break;
        case "right":
          report(engine.sort("right"));
          break;
        case "up":
          break;
      }
    },
  };
}
