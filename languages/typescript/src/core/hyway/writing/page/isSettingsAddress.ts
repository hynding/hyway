import type { HywayPage } from "../../HywayPage.js";

const SETTINGS = "settings";

/** Whether the page's address has all that its settings say (`address: settings`). */
export const isSettingsAddress = ({ address, settings }: HywayPage): boolean =>
  settings.length > 0 && address.join() === SETTINGS;
