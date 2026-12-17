import { getRequiredItem } from "../../../data-structures/arrays/getRequiredItem.js";

export class Polygon {
  constructor(
    public vertices: { x: number; y: number }[],
    public color = "black",
    public name = "Polygon",
  ) {}

  /** The vertex at `index` and the next one, wrapping from the last vertex to the first. */
  private getEdge(index: number): [{ x: number; y: number }, { x: number; y: number }] {
    const n = this.vertices.length;
    return [getRequiredItem(this.vertices, index), getRequiredItem(this.vertices, (index + 1) % n)];
  }

  getArea(): number {
    let area = 0;
    const n = this.vertices.length;
    for (let i = 0; i < n; i++) {
      const [a, b] = this.getEdge(i);
      area += a.x * b.y;
      area -= b.x * a.y;
    }
    return Math.abs(area) / 2;
  }

  getPerimeter(): number {
    let perimeter = 0;
    const n = this.vertices.length;
    for (let i = 0; i < n; i++) {
      const [a, b] = this.getEdge(i);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      perimeter += Math.sqrt(dx * dx + dy * dy);
    }
    return perimeter;
  }

  getCoordinates(): { x: number; y: number }[] {
    return this.vertices;
  }
}
