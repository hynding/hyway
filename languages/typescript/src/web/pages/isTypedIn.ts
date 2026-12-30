/** What the player types in or picks from, where keys have a use of their own. */
const FIELDS = 'form, select, textarea, input:not([type="image"])';

/** Whether an event comes from a form or a field, so that a key pressed there is not the game's. */
export const isTypedIn = ({ target }: Event): boolean =>
  target instanceof window.Element && target.closest(FIELDS) !== null;
