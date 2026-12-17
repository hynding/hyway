/** A shape, text or image that `Canvas.render` draws, picked by its `type`. */
export type CanvasAsset =
  | { type: "circle"; x: number; y: number; radius: number; color: string }
  | { type: "rectangle"; x: number; y: number; width: number; height: number; color: string }
  | { type: "line"; x1: number; y1: number; x2: number; y2: number; color: string; width: number }
  | {
      type: "polygon";
      points: { x: number; y: number }[];
      color: string;
      strokeColor: string;
      strokeWidth: number;
    }
  | { type: "text"; x: number; y: number; text: string; size: number; font: string; color: string }
  | { type: "image"; x: number; y: number; width: number; height: number; src: string };
