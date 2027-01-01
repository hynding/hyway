/** One way an action may turn out. */
export interface DecisionOutcome {
  /** How likely it is beside the action's other outcomes. */
  readonly probability: number;
  /** The state it leads to. */
  readonly state: number;
  readonly reward: number;
  /** Whether it ends the episode, so that no reward comes after it. */
  readonly isDone: boolean;
}
