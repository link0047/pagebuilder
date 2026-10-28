import { getContext, setContext } from "svelte";

export type ButtonGroupOrientation = "horizontal" | "vertical";

const BUTTON_GROUP_KEY = Symbol("BUTTON_GROUP");

/** What a ButtonGroup shares with its separators. Reads live state. */
export type ButtonGroupContext = {
  readonly orientation: ButtonGroupOrientation;
};

export function setButtonGroupContext(context: ButtonGroupContext): ButtonGroupContext {
  return setContext(BUTTON_GROUP_KEY, context);
}

export function getButtonGroupContext(): ButtonGroupContext | undefined {
  return getContext<ButtonGroupContext | undefined>(BUTTON_GROUP_KEY);
}
