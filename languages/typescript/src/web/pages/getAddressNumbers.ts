/**
 * The numbers an address gives after its `?` for some of the `names` (`?maxSpeed=24`). One that is
 * missing, or is no whole number above 0, is left out, so that what it would change stays as it is.
 */
export function getAddressNumbers<Name extends string>(
  search: string,
  names: readonly Name[],
): Partial<Record<Name, number>> {
  const given = new URLSearchParams(search);
  const numbers: Partial<Record<Name, number>> = {};
  for (const name of names) {
    const value = Number(given.get(name));
    if (Number.isInteger(value) && value > 0) numbers[name] = value;
  }
  return numbers;
}
