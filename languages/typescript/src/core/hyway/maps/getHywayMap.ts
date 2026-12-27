import { getParsedYaml } from "../../data-formats/yaml/getParsedYaml.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import { isJsonMap } from "../isJsonMap.js";
import { findNamer } from "./findNamer.js";
import type { HywayMap } from "./HywayMap.js";
import { hywayMapKeys } from "./hywayMapKeys.js";

type Keys = typeof hywayMapKeys;

const PLACEHOLDER = /\{\w+\}/g;
const RESERVED = "reserved";
const SECTIONS: readonly string[] = [...Object.keys(hywayMapKeys), RESERVED];

const getPlaceholders = (text: string): string[] => text.match(PLACEHOLDER) ?? [];

/** Whether `entries` has a text for every one of `keys`. */
const isTextMap = <Key extends string>(
  entries: object,
  keys: readonly Key[],
): entries is Readonly<Record<Key, string>> => {
  const texts = new Map<string, unknown>(Object.entries(entries));
  return keys.every((key) => typeof texts.get(key) === "string");
};

/** Reads one map's sections, each refused by name when it is not what hyway reads. */
class MapReader {
  private readonly sections: Readonly<Record<string, unknown>>;
  private readonly language: HywayLanguage;

  constructor(text: string, language: HywayLanguage) {
    const sections = getParsedYaml(text);
    this.language = language;
    this.sections = isJsonMap(sections) ? sections : {};
    this.refuseUnread(Object.keys(this.sections), SECTIONS, "");
  }

  getTexts<Section extends keyof Keys>(
    section: Section,
  ): Readonly<Record<Keys[Section][number], string>> {
    const keys: readonly Keys[Section][number][] = hywayMapKeys[section];
    const entries = this.getEntries(section);
    this.refuseUnread(Object.keys(entries), keys, `${section}: `);
    if (!isTextMap(entries, keys)) return this.refuseMissing(entries, section, keys);
    for (const key of keys) this.refuseOtherPlaceholders(key, entries[key]);
    return entries;
  }

  getReserved(): Readonly<Record<string, string>> {
    const entries = this.getEntries(RESERVED);
    const keys = Object.keys(entries);
    return isTextMap(entries, keys) ? entries : this.refuseMissing(entries, RESERVED, keys);
  }

  getNamer(kind: Keys["naming"][number], rule: string): (phrase: string) => string {
    return findNamer(rule) ?? this.refuse(`cannot name a ${kind} by ${rule}`);
  }

  private getEntries(section: string): object {
    const entries = this.sections[section];
    return isJsonMap(entries) ? entries : {};
  }

  private refuseUnread(found: readonly string[], read: readonly string[], place: string): void {
    const unread = found.find((key) => !read.includes(key));
    if (unread !== undefined) this.refuse(`says ${place}${unread}, which hyway does not read`);
  }

  private refuseMissing(entries: object, section: string, keys: readonly string[]): never {
    const missing = keys.filter((key) => !isTextMap(entries, [key]));
    return this.refuse(`does not say ${section}: ${missing.join(", ")}`);
  }

  /** What a map writes for a key puts every value the key names in its place, and no other. */
  private refuseOtherPlaceholders(key: string, template: string): void {
    const named = getPlaceholders(key);
    const placed = getPlaceholders(template);
    const missing = named.find((name) => !placed.includes(name));
    const unknown = placed.find((name) => !named.includes(name));
    if (missing !== undefined) this.refuse(`writes ${key} without ${missing}`);
    if (unknown !== undefined) this.refuse(`writes ${key} with an unknown ${unknown}`);
  }

  private refuse(problem: string): never {
    throw new RangeError(`the ${this.language} map ${problem}`);
  }
}

/**
 * The map that `text`, a language's `languages/hyway/maps/<language>.yaml`, holds. Throws a
 * RangeError when it leaves out something hyway reads, says something hyway does not, or says
 * it in a way hyway cannot use, and a YamlError when it is not YAML.
 */
export function getHywayMap(text: string, language: HywayLanguage): HywayMap {
  const reader = new MapReader(text, language);
  const rules = reader.getTexts("naming");
  return {
    naming: {
      function: reader.getNamer("function", rules.function),
      predicate: reader.getNamer("predicate", rules.predicate),
      transition: reader.getNamer("transition", rules.transition),
      creation: reader.getNamer("creation", rules.creation),
      type: reader.getNamer("type", rules.type),
      constant: reader.getNamer("constant", rules.constant),
    },
    types: reader.getTexts("types"),
    values: reader.getTexts("values"),
    operations: reader.getTexts("operations"),
    reserved: reader.getReserved(),
  };
}
