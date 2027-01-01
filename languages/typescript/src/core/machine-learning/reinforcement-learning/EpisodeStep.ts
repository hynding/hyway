/** What one step of an episode brought. */
export interface EpisodeStep {
  readonly state: number;
  readonly action: number;
  readonly reward: number;
  /** The state it led to, or null when the episode ended. */
  readonly next: number | null;
}
