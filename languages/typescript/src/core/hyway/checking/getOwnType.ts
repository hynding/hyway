/** A word that stands for any type (`<item>`), which the libraries call `T`. */
const ANY_TYPE = /<[a-z ]+>/g;

/** A type in a wrapping's words for its language (`Option<&<item>>`) as the library writes it. */
export function getOwnType(type: string): string {
  return type.replace(ANY_TYPE, "T");
}
