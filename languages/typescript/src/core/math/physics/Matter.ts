const DEFAULT_FRICTION = 0.1;
const DEFAULT_RESTITUTION = 0.5;

export class Matter {
  public density = 1;
  public mass = 1;
  public friction = DEFAULT_FRICTION;
  public restitution = DEFAULT_RESTITUTION;
  public magnetism = 0;
}
