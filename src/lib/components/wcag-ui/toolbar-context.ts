import { getContext, setContext } from "svelte";

export type ToolbarOrientation = "horizontal" | "vertical";

export type ToolbarContext = {
  readonly orientation: ToolbarOrientation;
};

const KEY = Symbol("wcag-ui-toolbar");

export function setToolbarContext(context: ToolbarContext): void {
  setContext(KEY, context);
}

export function getToolbarContext(): ToolbarContext | undefined {
  return getContext<ToolbarContext | undefined>(KEY);
}
