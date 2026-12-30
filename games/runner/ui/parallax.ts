/** One background layer, tiled horizontally and scrolled at `factor` times the world speed. */
export interface ParallaxLayer {
  /** File name in `ui/svg/`; a seamless horizontal tile. */
  image: string;
  /** 0 stays still, 1 moves with the ground. */
  factor: number;
  /** Tile size and top edge in world units (the view is 2400 x 1000). */
  tileWidth: number;
  top: number;
  height: number;
}

/** Back to front. Add, remove or reorder layers here; both renderers draw whatever is listed. */
export const PARALLAX_LAYERS: readonly ParallaxLayer[] = [
  { image: "sky.svg", factor: 0, tileWidth: 2400, top: 0, height: 1000 },
  { image: "mountains.svg", factor: 0.08, tileWidth: 2400, top: 350, height: 500 },
  { image: "hills.svg", factor: 0.25, tileWidth: 1800, top: 560, height: 300 },
  { image: "city.svg", factor: 0.5, tileWidth: 1600, top: 440, height: 420 },
  { image: "ground.svg", factor: 1, tileWidth: 400, top: 850, height: 150 },
];

/** Where the first tile starts, in (-tileWidth, 0], after scrolling `distance` world units. */
export function layerOffset(layer: ParallaxLayer, distance: number): number {
  const scrolled = (distance * layer.factor) % layer.tileWidth;
  return scrolled === 0 ? 0 : -scrolled;
}
