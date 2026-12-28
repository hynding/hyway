/**
 * Whether written `code` reads the variable or function called `name`: the name as a whole
 * word that is not a member of something (`world.name`, `Event::Name`) nor a key
 * (`name: value`). A path that starts with it (`Name::new`) reads it.
 */
export function isMentioned(code: string, name: string): boolean {
  return new RegExp(String.raw`(?<![.\w]|::)${name}\b(?!:(?!:))`).test(code);
}
