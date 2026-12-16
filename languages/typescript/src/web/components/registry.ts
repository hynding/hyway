const templates = new Map<string, HTMLTemplateElement>();
const localNames = new Map<string, string>();

/** The templates `register` loads, by name, and the tag names they are defined under. */
// eslint-disable-next-line @typescript-eslint/no-extraneous-class, hyway/file-name-matches-export -- published as hyway/web/components/registry; becomes functions in 2.0
export class Registry {
  /** Defines the template `name` under the tag `localName`; throws when `name` already has one. */
  static useLocalName(localName: string, name: string): void {
    if (localNames.has(name)) {
      throw new Error(`Custom template with name ${name} already exists`);
    }
    localNames.set(name, localName);
  }

  /** The tag name the template `name` is defined under: its local name, or `name` itself. */
  static getLocalName(name: string): string {
    return localNames.get(name) ?? name;
  }

  /** Keeps `template` as `name`; throws when `name` is taken. */
  static add(name: string, template: HTMLTemplateElement): void {
    if (templates.has(name)) {
      throw new Error(`Template with name ${name} already exists`);
    }
    templates.set(name, template);
  }

  /** The template kept as `name`, if there is one. */
  static lookup(name: string): HTMLTemplateElement | undefined {
    return templates.get(name);
  }
}
