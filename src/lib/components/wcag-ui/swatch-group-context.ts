import { getContext, setContext } from "svelte";
import type { ChoiceSize } from "./choice.types";

const SWATCH_GROUP_KEY = Symbol("SWATCH_GROUP");

/** What a SwatchGroup shares with its swatches. Every member reads live state. */
export type SwatchGroupContext = {
  readonly name: string;
  readonly value: string | number | undefined;
  readonly size: ChoiceSize | undefined;
  readonly disabled: boolean;
  readonly required: boolean;
  readonly invalid: boolean;
  select(value: string | number | undefined): void;
};

export function setSwatchGroupContext(context: SwatchGroupContext): SwatchGroupContext {
  return setContext(SWATCH_GROUP_KEY, context);
}

export function getSwatchGroupContext(): SwatchGroupContext | undefined {
  return getContext<SwatchGroupContext | undefined>(SWATCH_GROUP_KEY);
}
