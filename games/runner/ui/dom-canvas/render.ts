import { getCanvasContext } from "hyway/web/dom-helpers/getCanvasContext";
import { VIEW_HEIGHT, VIEW_WIDTH } from "../../typescript/src/index.ts";
import { assetUrl } from "../assets.ts";
import type { Snapshot } from "../engine.ts";
import { PARALLAX_LAYERS, layerOffset } from "../parallax.ts";
import type { SceneRenderer } from "../renderer.ts";
import { sceneSprites } from "../scene.ts";

const TILE_OVERLAP = 1;

const images = new Map<string, HTMLImageElement>();
/** Loads once; returns null until the image can be drawn (the next frame will try again). */
function loaded(name: string): HTMLImageElement | null {
  let img = images.get(name);
  if (!img) {
    img = new Image();
    img.src = assetUrl(name);
    images.set(name, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Matches the canvas's pixel size to its CSS size, so the wide view stays sharp at any scale. */
function fitToDisplay(canvas: HTMLCanvasElement): number {
  const width = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
  const height = Math.round((width * VIEW_HEIGHT) / VIEW_WIDTH);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return width / VIEW_WIDTH;
}

/** Draws the parallax layers and every sprite with drawImage, in world units scaled to the canvas. */
export function createCanvasRenderer(canvas: HTMLCanvasElement): SceneRenderer {
  const ctx = getCanvasContext(canvas);

  const drawLayers = (distance: number) => {
    for (const layer of PARALLAX_LAYERS) {
      const img = loaded(layer.image);
      if (!img) continue;
      for (let x = layerOffset(layer, distance); x < VIEW_WIDTH; x += layer.tileWidth) {
        // One unit of overlap hides the hairline seam that scaling leaves between tiles.
        ctx.drawImage(img, x, layer.top, layer.tileWidth + TILE_OVERLAP, layer.height);
      }
    }
  };

  const drawSprites = (snapshot: Snapshot) => {
    for (const { sheet, placement } of sceneSprites(snapshot)) {
      const img = loaded(sheet.image);
      if (!img) continue;
      const frameWidth = img.naturalWidth / sheet.frameCount;
      const { frame, left, top, width, height } = placement;
      ctx.drawImage(
        img,
        frame * frameWidth,
        0,
        frameWidth,
        img.naturalHeight,
        left,
        top,
        width,
        height,
      );
    }
  };

  return {
    render(snapshot) {
      const scale = fitToDisplay(canvas);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      drawLayers(snapshot.distance);
      drawSprites(snapshot);
    },
  };
}
