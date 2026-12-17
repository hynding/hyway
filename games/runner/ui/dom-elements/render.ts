import { VIEW_HEIGHT, VIEW_WIDTH } from "../../typescript/src/constants.ts";
import { assetUrl } from "../assets.ts";
import type { SceneRenderer } from "../engine.ts";
import { PARALLAX_LAYERS, layerOffset } from "../parallax.ts";
import type { ParallaxLayer } from "../parallax.ts";
import { sceneSprites } from "../scene.ts";
import type { SceneSprite } from "../scene.ts";
import { toPercent } from "../toPercent.ts";

const percentOfWidth = (units: number) => toPercent(units / VIEW_WIDTH);
const percentOfHeight = (units: number) => toPercent(units / VIEW_HEIGHT);

/**
 * A layer is a clipped band holding a strip one tile wider than the view; sliding the strip by
 * up to one tile (a percentage of its own width) scrolls the repeating background seamlessly.
 */
function createLayer(board: HTMLElement, layer: ParallaxLayer): HTMLElement {
  const band = document.createElement("div");
  band.className = "layer";
  band.style.top = percentOfHeight(layer.top);
  band.style.height = percentOfHeight(layer.height);
  const strip = document.createElement("div");
  const stripWidth = VIEW_WIDTH + layer.tileWidth;
  strip.className = "layer-strip";
  strip.style.width = percentOfWidth(stripWidth);
  strip.style.backgroundImage = `url("${assetUrl(layer.image)}")`;
  strip.style.backgroundSize = `${toPercent(layer.tileWidth / stripWidth)} 100%`;
  band.append(strip);
  board.append(band);
  return strip;
}

function placeSpriteElement(element: HTMLElement, { sheet, placement }: SceneSprite): void {
  const { frame, left, top, width, height } = placement;
  element.style.left = percentOfWidth(left);
  element.style.top = percentOfHeight(top);
  element.style.width = percentOfWidth(width);
  element.style.height = percentOfHeight(height);
  element.style.backgroundImage = `url("${assetUrl(sheet.image)}")`;
  element.style.backgroundSize = `${toPercent(sheet.frameCount)} 100%`;
  element.style.backgroundPositionX =
    sheet.frameCount > 1 ? toPercent(frame / (sheet.frameCount - 1)) : "0";
}

/** Renders with absolutely positioned elements: background strips for parallax, sprite-sheet backgrounds for entities. */
export function createElementRenderer(board: HTMLElement): SceneRenderer {
  const strips = PARALLAX_LAYERS.map((layer) => ({ layer, strip: createLayer(board, layer) }));
  const entities = document.createElement("div");
  entities.className = "entities";
  board.append(entities);
  const elements = new Map<string, HTMLElement>();

  return {
    render(snapshot) {
      for (const { layer, strip } of strips) {
        strip.style.transform = `translateX(${toPercent(layerOffset(layer, snapshot.distance) / (VIEW_WIDTH + layer.tileWidth))})`;
      }
      const sprites = sceneSprites(snapshot);
      const keys = new Set(sprites.map((sprite) => sprite.key));
      for (const [key, element] of elements) {
        if (keys.has(key)) continue;
        element.remove();
        elements.delete(key);
      }
      for (const sprite of sprites) {
        let element = elements.get(sprite.key);
        if (!element) {
          element = document.createElement("div");
          element.className = "sprite";
          elements.set(sprite.key, element);
        }
        // Appending in draw order keeps the stacking right as sprites come and go.
        entities.append(element);
        placeSpriteElement(element, sprite);
      }
    },
  };
}
