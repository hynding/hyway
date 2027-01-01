/** What a method has to show after some of its rounds. */
export interface FoundTour {
  /** The places in the order they are visited. */
  readonly tour: readonly number[];
  /** How strong the ants' trail between every two places is; left out by what leaves none. */
  readonly trails?: readonly (readonly number[])[];
}
