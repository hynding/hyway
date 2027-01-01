/** The distinct labels in order of first appearance, and the place among them of each label. */
export const getLabelIndices = <Label>(
  labels: readonly Label[],
): { distinct: Label[]; indices: number[] } => {
  const places = new Map<Label, number>();
  const indices = labels.map((label) => {
    const place = places.get(label) ?? places.size;
    places.set(label, place);
    return place;
  });
  return { distinct: [...places.keys()], indices };
};
