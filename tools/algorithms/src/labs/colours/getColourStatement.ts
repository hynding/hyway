/** A state and a colour, each by its place. */
interface RegionColour {
  readonly region: number;
  readonly colour: number;
}

/** The number of the statement that a state has a colour, from 1 up. */
export const getColourStatement = ({ region, colour }: RegionColour, colourCount: number): number =>
  region * colourCount + colour + 1;
