import type { HywayAction } from "../HywayAction.js";
import type { HywayDrawing } from "../HywayDrawing.js";
import { getFound } from "./getFound.js";
import { getWithLocals } from "./getWithLocals.js";
import type { HywayScope } from "./HywayScope.js";

const DIRECTION = "direction";

/** An action handed the way a swipe goes after what it says itself. */
const getDirected = ({ phrase, inputs }: HywayAction): HywayAction => ({
  phrase,
  inputs: [...inputs, { kind: "name", name: DIRECTION }],
});

/** What a press of a drawn picture does and what a swipe from it does, as fields of its sprite. */
export function getTypeScriptPresses(
  scope: HywayScope,
  { pressed, swiped }: Pick<HywayDrawing, "pressed" | "swiped">,
): string[] {
  const getStatement = (action: HywayAction): string =>
    getFound(scope.getPress, "what a press does")(action);
  const direction = { name: DIRECTION, type: DIRECTION };
  return [
    ...(pressed === null ? [] : [`press: () => { ${getStatement(pressed)} }`]),
    ...(swiped === null
      ? []
      : [
          `swipe: (${DIRECTION}) => { ${getWithLocals(scope, [direction], () => getStatement(getDirected(swiped)))} }`,
        ]),
  ];
}
