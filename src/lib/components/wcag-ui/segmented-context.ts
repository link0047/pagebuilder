import { getContext, setContext } from "svelte";
import type { ChoiceColor, ChoiceSize } from "./choice.types";

export type SegmentedVariant = "filled" | "outlined";
export type SegmentedShape = "default" | "square" | "pill";

const SEGMENTED_KEY = Symbol("SEGMENTED_CONTROL");

/** What a SegmentedControl shares with its buttons. Every member reads live state. */
export type SegmentedContext = {
  readonly name: string;
  readonly multiple: boolean;
  readonly variant: SegmentedVariant;
  readonly size: ChoiceSize;
  readonly color: ChoiceColor;
  readonly shape: SegmentedShape;
  readonly disabled: boolean;
  readonly required: boolean;
  isSelected(value: string): boolean;
  /** Single: choose `value`. Multiple: flip it. */
  toggle(value: string): void;
};

export function setSegmentedContext(context: SegmentedContext): SegmentedContext {
  return setContext(SEGMENTED_KEY, context);
}

export function getSegmentedContext(): SegmentedContext | undefined {
  return getContext<SegmentedContext | undefined>(SEGMENTED_KEY);
}
