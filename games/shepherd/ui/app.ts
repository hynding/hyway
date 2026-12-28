import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { assetUrl, ICONS } from "./assets.ts";
import type { GameEvent, GameStatus, Kind } from "../typescript/src/index.ts";
import type { Engine, Snapshot } from "./engine.ts";
import type { FieldRenderer } from "./renderer.ts";

const OVER_TITLES: Record<Exclude<GameStatus, "playing">, string> = {
  won: "You out-herded the shepherd!",
  lost: "The shepherd wins this time",
  tied: "A tie with the shepherd",
};

const CHOICES: readonly Kind[] = ["left", "stray", "right"];

/** Keys that sort the waiting critter. */
const KEY_CHOICES: Readonly<Record<string, Kind>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowDown: "stray",
  KeyA: "left",
  KeyD: "right",
  KeyS: "stray",
};

const element = (id: string): HTMLElement => getRequiredElement(id, HTMLElement);

/** Shows the round, both scores and, once the game is over, the overlay. */
function drawHud(snapshot: Snapshot): void {
  element("round").textContent = `${snapshot.round}/${snapshot.rounds}`;
  element("player-score").textContent = String(snapshot.playerScore);
  element("shepherd-score").textContent = String(snapshot.shepherdScore);
  const isOver = snapshot.status !== "playing";
  element("overlay").hidden = !isOver;
  if (snapshot.status === "playing") return;
  element("overlay-title").textContent = OVER_TITLES[snapshot.status];
  element("overlay-text").textContent =
    `You ${snapshot.playerScore} · Shepherd ${snapshot.shepherdScore}`;
}

/** "✓" when `said` matches what the critter was, else "✗". */
const mark = (said: Kind, kind: Kind): string => (said === kind ? "✓" : "✗");

/** One line on what the last critter was and who got it right. */
function getVerdict(events: readonly GameEvent[]): string {
  const sorted = events.find((event) => event.type === "sorted");
  if (sorted?.type !== "sorted") return "";
  const { choice, shepherdChoice, kind, anomalyScore } = sorted;
  const what = kind === "stray" ? "a stray" : `from the ${kind} herd`;
  return (
    `It was ${what}. You said ${choice} ${mark(choice, kind)} · ` +
    `the shepherd said ${shepherdChoice} ${mark(shepherdChoice, kind)} ` +
    `(stray score ${anomalyScore.toFixed(2)})`
  );
}

/** Wires the buttons, keys, HUD and overlay to an engine and renderer. Both UIs and both engines use this. */
export function startGame(engine: Engine, renderer: FieldRenderer): void {
  getRequiredElement("restart-icon", HTMLImageElement).src = assetUrl(ICONS.restart);
  const draw = (): void => {
    const snapshot = engine.snapshot();
    renderer.render(snapshot);
    drawHud(snapshot);
  };
  const choose = (choice: Kind): void => {
    if (engine.snapshot().status !== "playing") return;
    element("verdict").textContent = getVerdict(engine.sort(choice));
    draw();
  };
  const restart = (): void => {
    engine.restart();
    element("verdict").textContent = "";
    draw();
  };
  for (const button of document.querySelectorAll<HTMLButtonElement>("button[data-choice]")) {
    const choice = CHOICES.find((candidate) => candidate === button.dataset.choice);
    if (choice === undefined) continue;
    button.addEventListener("click", () => {
      choose(choice);
    });
  }
  window.addEventListener("keydown", (event) => {
    const choice = KEY_CHOICES[event.code];
    if (choice === undefined) return;
    event.preventDefault();
    choose(choice);
  });
  element("restart").addEventListener("click", restart);
  element("overlay-button").addEventListener("click", restart);
  draw();
}
