import type { ComponentState } from "../ComponentState.js";
import { bindClick } from "./bindClick.js";
import { bindForEach } from "./bindForEach.js";
import { bindShow } from "./bindShow.js";
import { bindText } from "./bindText.js";
import { bindValue } from "./bindValue.js";
import { bindWhen } from "./bindWhen.js";
import type { ComponentView } from "./ComponentView.js";

/** The directives, in binding order: lists first, so they copy their children before anything changes them. */
const DIRECTIVES = [bindForEach, bindText, bindValue, bindClick, bindWhen, bindShow];

/** Binds every directive in `root` to `state` through `view`. */
export const bindDirectives = (
  root: ParentNode,
  state: ComponentState,
  view: ComponentView,
): void => {
  DIRECTIVES.forEach((bind) => {
    bind(root, state, view);
  });
};
