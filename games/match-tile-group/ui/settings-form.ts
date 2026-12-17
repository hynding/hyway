import {
  MAX_BOARD_LENGTH,
  MAX_MATCH_SIZE,
  MAX_TILE_KINDS,
  MIN_BOARD_LENGTH,
  MIN_MATCH_SIZE,
  MIN_TILE_KINDS,
  SIDES,
} from "../typescript/src/constants.ts";
import { boxSize } from "../typescript/src/matching.ts";
import { DEFAULT_OPTIONS, maxBlastRadius, resolveOptions } from "../typescript/src/options.ts";
import type { Options, Side } from "./engine.ts";
import { optionsProblem } from "./settings.ts";
import type { LoadedSettings, Settings } from "./settings.ts";

type NumberKey = "width" | "height" | "matchSize" | "tileKinds";

const NUMBER_FIELDS: { key: NumberKey; label: string; min: number; max: number }[] = [
  { key: "width", label: "Columns", min: MIN_BOARD_LENGTH, max: MAX_BOARD_LENGTH },
  { key: "height", label: "Rows", min: MIN_BOARD_LENGTH, max: MAX_BOARD_LENGTH },
  { key: "matchSize", label: "Tiles to match", min: MIN_MATCH_SIZE, max: MAX_MATCH_SIZE },
  { key: "tileKinds", label: "Tile kinds", min: MIN_TILE_KINDS, max: MAX_TILE_KINDS },
];

const SIDE_LABELS: Record<Side, string> = {
  top: "Top",
  bottom: "Bottom",
  left: "Left",
  right: "Right",
};
const MAX_MOVE_LIMIT = 999;

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

function labelled(text: string, input: HTMLInputElement): HTMLLabelElement {
  return element(
    "label",
    { className: input.type === "checkbox" ? "check" : "field" },
    input.type === "checkbox" ? [input, text] : [text, input],
  );
}

/** The label row a control sits in, so the whole row can be hidden. */
function rowOf(input: HTMLInputElement): HTMLLabelElement {
  const row = input.closest("label");
  if (row === null) throw new TypeError(`The "${input.name}" control is not in a label`);
  return row;
}

/** The form's controls, built once from the field lists. */
interface Controls {
  numbers: Record<NumberKey, HTMLInputElement>;
  sides: Record<Side, HTMLInputElement>;
  moveLimit: HTMLInputElement;
  noLimit: HTMLInputElement;
  showIncoming: HTMLInputElement;
  boxMatches: HTMLInputElement;
  boxLabel: HTMLElement;
  explodingBoxes: HTMLInputElement;
  blastRadius: HTMLInputElement;
  problem: HTMLElement;
}

function boxLabelText(matchSize: number): string {
  const { short, long } = boxSize(matchSize);
  return `Match ${short}×${long} boxes`;
}

/** Keeps the box controls in step: the box label follows the match size, and each box option only shows when it applies. */
function refreshBoxControls(controls: Controls): void {
  const matchSize = Number(controls.numbers.matchSize.value);
  if (matchSize >= MIN_MATCH_SIZE && matchSize <= MAX_MATCH_SIZE) {
    controls.boxLabel.textContent = boxLabelText(matchSize);
  }
  const maxRadius = Math.max(
    1,
    maxBlastRadius(Number(controls.numbers.width.value), Number(controls.numbers.height.value)),
  );
  controls.blastRadius.max = String(maxRadius);
  if (Number(controls.blastRadius.value) > maxRadius) {
    controls.blastRadius.value = String(maxRadius);
  }
  rowOf(controls.explodingBoxes).hidden = !controls.boxMatches.checked;
  rowOf(controls.blastRadius).hidden =
    !controls.boxMatches.checked || !controls.explodingBoxes.checked;
}

const numberInput = (props: Partial<HTMLInputElement>) =>
  element("input", { type: "number", ...props });
const checkbox = (props: Partial<HTMLInputElement>) =>
  element("input", { type: "checkbox", ...props });

function createControls(): Controls {
  const numbers = Object.fromEntries(
    NUMBER_FIELDS.map(({ key, min, max }) => [
      key,
      numberInput({ name: key, min: String(min), max: String(max), required: true }),
    ]),
  ) as Record<NumberKey, HTMLInputElement>;
  const sides = Object.fromEntries(
    SIDES.map((side) => [side, checkbox({ name: "sides", value: side })]),
  ) as Record<Side, HTMLInputElement>;
  return {
    numbers,
    sides,
    moveLimit: numberInput({ name: "moveLimit", min: "1", max: String(MAX_MOVE_LIMIT) }),
    noLimit: checkbox({ name: "noLimit" }),
    showIncoming: checkbox({ name: "incoming" }),
    boxMatches: checkbox({ name: "boxMatches" }),
    boxLabel: element("span"),
    explodingBoxes: checkbox({ name: "explodingBoxes" }),
    blastRadius: numberInput({ name: "blastRadius", min: "1", required: true }),
    problem: element("p", { className: "problem", role: "alert" }),
  };
}

const fieldset = (legend: string, rows: HTMLElement[]) =>
  element("fieldset", {}, [element("legend", { textContent: legend }), ...rows]);

function layOutForm(form: HTMLFormElement, controls: Controls): void {
  form.replaceChildren(
    element("h2", { textContent: "Settings" }),
    fieldset(
      "Board",
      NUMBER_FIELDS.map(({ key, label }) => labelled(label, controls.numbers[key])),
    ),
    fieldset("Boxes", [
      element("label", { className: "check" }, [controls.boxMatches, controls.boxLabel]),
      labelled("Exploding boxes", controls.explodingBoxes),
      labelled("Blast radius", controls.blastRadius),
    ]),
    fieldset(
      "New tiles come from",
      SIDES.map((side) => labelled(SIDE_LABELS[side], controls.sides[side])),
    ),
    fieldset("Moves", [
      labelled("Move limit", controls.moveLimit),
      labelled("No limit", controls.noLimit),
    ]),
    fieldset("Display", [labelled("Show the next tiles outside the board", controls.showIncoming)]),
    controls.problem,
    element("button", { type: "submit", textContent: "New game" }),
  );
}

function buildControls(form: HTMLFormElement): Controls {
  const controls = createControls();
  layOutForm(form, controls);
  controls.noLimit.addEventListener("change", () => {
    controls.moveLimit.disabled = controls.noLimit.checked;
  });
  form.addEventListener("input", () => {
    refreshBoxControls(controls);
  });
  return controls;
}

function fill(controls: Controls, settings: Settings): void {
  const { options } = settings;
  for (const { key } of NUMBER_FIELDS) controls.numbers[key].value = String(options[key]);
  for (const side of SIDES) controls.sides[side].checked = options.sides.includes(side);
  controls.noLimit.checked = options.moveLimit === null;
  controls.moveLimit.disabled = options.moveLimit === null;
  // While "No limit" is ticked, the disabled field keeps the default to come back to.
  controls.moveLimit.value = String(options.moveLimit ?? DEFAULT_OPTIONS.moveLimit);
  controls.showIncoming.checked = settings.shouldShowIncoming;
  controls.boxMatches.checked = options.boxMatches;
  controls.explodingBoxes.checked = options.explodingBoxes;
  controls.blastRadius.value = String(options.blastRadius);
  refreshBoxControls(controls);
}

function read(controls: Controls): { options: Options; shouldShowIncoming: boolean } {
  const options: Options = {
    sides: SIDES.filter((side) => controls.sides[side].checked),
    moveLimit: controls.noLimit.checked ? null : Number(controls.moveLimit.value),
    boxMatches: controls.boxMatches.checked,
    // Hidden options don't apply: exploding needs boxes, and the radius keeps its value for later.
    explodingBoxes: controls.boxMatches.checked && controls.explodingBoxes.checked,
    blastRadius: Number(controls.blastRadius.value),
  };
  for (const { key } of NUMBER_FIELDS) options[key] = Number(controls.numbers[key].value);
  return { options, shouldShowIncoming: controls.showIncoming.checked };
}

/**
 * Fills the settings form and calls `apply` with checked settings when it is submitted. The game's own
 * option checks decide what is valid, so the form shows the same messages a new game would throw.
 */
export function bindSettingsForm(
  form: HTMLFormElement,
  initial: LoadedSettings,
  apply: (settings: Settings) => void,
): void {
  const controls = buildControls(form);
  fill(controls, initial.settings);
  controls.problem.textContent =
    initial.problem === null ? "" : `${initial.problem}; using the defaults.`;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { options, shouldShowIncoming } = read(controls);
    const problem = optionsProblem(options);
    controls.problem.textContent = problem ?? "";
    if (problem !== null) return;
    apply({ options: resolveOptions(options), shouldShowIncoming });
  });
}
