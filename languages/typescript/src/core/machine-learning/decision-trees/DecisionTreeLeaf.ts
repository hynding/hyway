/** A decision tree node that predicts one label. */
export interface DecisionTreeLeaf<Label> {
  readonly kind: "leaf";
  readonly label: Label;
}
