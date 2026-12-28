import { getCritterLook, SPOT_SIZE } from "../critter-look.ts";
import type { Snapshot } from "../engine.ts";
import { FIELD_HEIGHT, FIELD_WIDTH, getPlacements } from "../field-layout.ts";
import type { Placement } from "../field-layout.ts";
import type { FieldRenderer } from "../renderer.ts";

const PERCENT = 100;

/** Layout units as a percentage of the field's width or height. */
const percent = (value: number, whole: number): string => `${(value / whole) * PERCENT}%`;

function critterElement(placement: Placement): HTMLElement {
  const look = getCritterLook(placement.look);
  const diameter = placement.cell * look.radiusShare;
  const body = document.createElement("div");
  body.className = `critter critter-${placement.role}`;
  body.style.left = percent(placement.x - diameter / 2, FIELD_WIDTH);
  body.style.top = percent(placement.y - diameter / 2, FIELD_HEIGHT);
  body.style.width = percent(diameter, FIELD_WIDTH);
  body.style.height = percent(diameter, FIELD_HEIGHT);
  body.style.background = look.colour;
  for (const spot of look.spots) {
    const dot = document.createElement("span");
    dot.className = "spot";
    dot.style.background = look.spotColour;
    dot.style.width = percent(2 * SPOT_SIZE, 2);
    dot.style.height = percent(2 * SPOT_SIZE, 2);
    dot.style.left = percent(1 + spot.x - SPOT_SIZE, 2);
    dot.style.top = percent(1 + spot.y - SPOT_SIZE, 2);
    body.append(dot);
  }
  return body;
}

/** Draws the field as positioned elements inside `field`, which holds the two pens' backgrounds. */
export function createDomRenderer(field: HTMLElement): FieldRenderer {
  const critters = document.createElement("div");
  critters.className = "critters";
  field.append(critters);
  return {
    render(snapshot: Snapshot) {
      critters.replaceChildren(...getPlacements(snapshot).map(critterElement));
    },
  };
}
