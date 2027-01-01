/** A list of names with `name` put in, or taken out where it was in. */
export const getToggledText = (list: string, name: string): string => {
  const names = list.split(" ").filter((other) => other !== "");
  const others = names.filter((other) => other !== name);
  return (others.length < names.length ? others : [...names, name]).join(" ");
};
