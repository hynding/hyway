import { getCanvasContext } from "hyway/web/dom-helpers/getCanvasContext";
import { FIELD_COLOURS } from "../assets.ts";
import { getCritterLook, SPOT_SIZE } from "../critter-look.ts";
import type { Snapshot } from "../engine.ts";
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  getPlacements,
  PEN_PIXEL_WIDTH,
  penLeft,
} from "../field-layout.ts";
import type { Placement } from "../field-layout.ts";
import type { FieldRenderer } from "../renderer.ts";

const OUTLINE_WIDTH = 2;
const OUTLINE_COLOUR = "rgba(0, 0, 0, 0.35)";

function drawGround(context: CanvasRenderingContext2D): void {
  context.fillStyle = FIELD_COLOURS.meadow;
  context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  context.fillStyle = FIELD_COLOURS.pen;
  for (const pen of ["left", "right"] as const) {
    context.fillRect(penLeft(pen), 0, PEN_PIXEL_WIDTH, FIELD_HEIGHT);
  }
}

function drawCritter(context: CanvasRenderingContext2D, placement: Placement): void {
  const look = getCritterLook(placement.look);
  const radius = (placement.cell / 2) * look.radiusShare;
  context.beginPath();
  context.arc(placement.x, placement.y, radius, 0, 2 * Math.PI);
  context.fillStyle = look.colour;
  context.fill();
  context.lineWidth = OUTLINE_WIDTH;
  context.strokeStyle = OUTLINE_COLOUR;
  context.stroke();
  context.fillStyle = look.spotColour;
  for (const spot of look.spots) {
    context.beginPath();
    const x = placement.x + spot.x * radius;
    const y = placement.y + spot.y * radius;
    context.arc(x, y, radius * SPOT_SIZE, 0, 2 * Math.PI);
    context.fill();
  }
}

/** Draws the field on a canvas, scaled to the canvas's width. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): FieldRenderer {
  const context = getCanvasContext(canvas);
  return {
    render(snapshot: Snapshot) {
      const scale = (canvas.clientWidth * window.devicePixelRatio) / FIELD_WIDTH;
      canvas.width = FIELD_WIDTH * scale;
      canvas.height = FIELD_HEIGHT * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      drawGround(context);
      for (const placement of getPlacements(snapshot)) drawCritter(context, placement);
    },
  };
}
