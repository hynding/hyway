/** The element with `id` in `root`, checked to be a `type`; throws a TypeError when it is missing or of another type. */
export const getRequiredElement = <T extends Element>(
  id: string,
  type: abstract new () => T,
  root: NonElementParentNode = document,
): T => {
  const element = root.getElementById(id);
  if (element === null) {
    throw new TypeError(`No element has the id "${id}"`);
  }
  if (!(element instanceof type)) {
    throw new TypeError(`The element "${id}" is not a ${type.name}`);
  }
  return element;
};
