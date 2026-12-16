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
import type { Settings } from "./settings.ts";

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

/** The form's controls, built once from the field lists. */
interface Controls {
  numbers: Record<NumberKey, HTMLInputElement>;
  sides: Record<Side, HTMLInputElement>;
  moveLimit: HTMLInputElement;
  noLimit: HTMLInputElement;
  showIncoming: HTMLInputElement;
  boxMatches: HTMLInputElement;
  /** The box matches label, which names the box for the current match size. */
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
  if (matchSize >= MIN_MATCH_SIZE && matchSize <= MAX_MATCH_SIZE)
    controls.boxLabel.textContent = boxLabelText(matchSize);
  const maxRadius = Math.max(
    1,
    maxBlastRadius(Number(controls.numbers.width.value), Number(controls.numbers.height.value)),
  );
  controls.blastRadius.max = String(maxRadius);
  if (Number(controls.blastRadius.value) > maxRadius)
    controls.blastRadius.value = String(maxRadius);
  const explodingRow = controls.explodingBoxes.closest("label")!;
  const radiusRow = controls.blastRadius.closest("label")!;
  explodingRow.hidden = !controls.boxMatches.checked;
  radiusRow.hidden = !controls.boxMatches.checked || !controls.explodingBoxes.checked;
}

function buildControls(form: HTMLFormElement): Controls {
  const numbers = Object.fromEntries(
    NUMBER_FIELDS.map(({ key, min, max }) => [
      key,
      element("input", {
        type: "number",
        name: key,
        min: String(min),
        max: String(max),
        required: true,
      }),
    ]),
  ) as Record<NumberKey, HTMLInputElement>;
  const sides = Object.fromEntries(
    SIDES.map((side) => [side, element("input", { type: "checkbox", name: "sides", value: side })]),
  ) as Record<Side, HTMLInputElement>;
  const moveLimit = element("input", {
    type: "number",
    name: "moveLimit",
    min: "1",
    max: String(MAX_MOVE_LIMIT),
  });
  const noLimit = element("input", { type: "checkbox", name: "noLimit" });
  const showIncoming = element("input", { type: "checkbox", name: "incoming" });
  const problem = element("p", {
    className: "problem",
    role: "alert",
  } as Partial<HTMLParagraphElement>);
  noLimit.addEventListener("change", () => (moveLimit.disabled = noLimit.checked));
  const boxMatches = element("input", { type: "checkbox", name: "boxMatches" });
  const boxLabel = element("span");
  const explodingBoxes = element("input", { type: "checkbox", name: "explodingBoxes" });
  const blastRadius = element("input", {
    type: "number",
    name: "blastRadius",
    min: "1",
    required: true,
  });

  form.replaceChildren(
    element("h2", { textContent: "Settings" }),
    element("fieldset", {}, [
      element("legend", { textContent: "Board" }),
      ...NUMBER_FIELDS.map(({ key, label }) => labelled(label, numbers[key])),
    ]),
    element("fieldset", {}, [
      element("legend", { textContent: "Boxes" }),
      element("label", { className: "check" }, [boxMatches, boxLabel]),
      labelled("Exploding boxes", explodingBoxes),
      labelled("Blast radius", blastRadius),
    ]),
    element("fieldset", {}, [
      element("legend", { textContent: "New tiles come from" }),
      ...SIDES.map((side) => labelled(SIDE_LABELS[side], sides[side])),
    ]),
    element("fieldset", {}, [
      element("legend", { textContent: "Moves" }),
      labelled("Move limit", moveLimit),
      labelled("No limit", noLimit),
    ]),
    element("fieldset", {}, [
      element("legend", { textContent: "Display" }),
      labelled("Show the next tiles outside the board", showIncoming),
    ]),
    problem,
    element("button", { type: "submit", textContent: "New game" }),
  );
  const controls = {
    numbers,
    sides,
    moveLimit,
    noLimit,
    showIncoming,
    boxMatches,
    boxLabel,
    explodingBoxes,
    blastRadius,
    problem,
  };
  form.addEventListener("input", () => refreshBoxControls(controls));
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
  controls.showIncoming.checked = settings.showIncoming;
  controls.boxMatches.checked = options.boxMatches;
  controls.explodingBoxes.checked = options.explodingBoxes;
  controls.blastRadius.value = String(options.blastRadius);
  refreshBoxControls(controls);
}

function read(controls: Controls): { options: Options; showIncoming: boolean } {
  const options: Options = {
    sides: SIDES.filter((side) => controls.sides[side].checked),
    moveLimit: controls.noLimit.checked ? null : Number(controls.moveLimit.value),
    boxMatches: controls.boxMatches.checked,
    // Hidden options don't apply: exploding needs boxes, and the radius keeps its value for later.
    explodingBoxes: controls.boxMatches.checked && controls.explodingBoxes.checked,
    blastRadius: Number(controls.blastRadius.value),
  };
  for (const { key } of NUMBER_FIELDS) options[key] = Number(controls.numbers[key].value);
  return { options, showIncoming: controls.showIncoming.checked };
}

/**
 * Fills the settings form and calls `apply` with checked settings when it is submitted. The game's own
 * option checks decide what is valid, so the form shows the same messages a new game would throw.
 */
export function bindSettingsForm(
  form: HTMLFormElement,
  settings: Settings,
  problem: string | null,
  apply: (settings: Settings) => void,
): void {
  const controls = buildControls(form);
  fill(controls, settings);
  controls.problem.textContent = problem ? `${problem}; using the defaults.` : "";
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { options, showIncoming } = read(controls);
    const found = optionsProblem(options);
    controls.problem.textContent = found ?? "";
    if (found) return;
    apply({ options: resolveOptions(options), showIncoming });
  });
}
