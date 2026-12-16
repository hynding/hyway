// https://en.wikipedia.org/wiki/Particle

export class Particle {
  public mass = 1;
  public radius = 1;
  public position: { x: number; y: number } = { x: 0, y: 0 };
  public velocity: { x: number; y: number } = { x: 0, y: 0 };
  public acceleration: { x: number; y: number } = { x: 0, y: 0 };
  public force: { x: number; y: number } = { x: 0, y: 0 };
  public angle = 0;
  public angularVelocity = 0;
  public angularAcceleration = 0;
}
