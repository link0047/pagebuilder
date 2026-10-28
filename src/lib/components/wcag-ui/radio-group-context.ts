import { getContext, setContext } from "svelte";
import type { ChoiceColor, ChoiceLabelPosition, ChoiceSize } from "./choice.types";

const RADIO_GROUP_KEY = Symbol("RADIO_GROUP");

/** What a RadioGroup shares with its radios. Every member reads live state. */
export type RadioGroupContext = {
  readonly name: string;
  readonly value: string | number | undefined;
  readonly size: ChoiceSize | undefined;
  readonly color: ChoiceColor | undefined;
  readonly labelPosition: ChoiceLabelPosition | undefined;
  readonly disabled: boolean;
  readonly required: boolean;
  readonly invalid: boolean;
  select(value: string | number | undefined): void;
};

export function setRadioGroupContext(context: RadioGroupContext): RadioGroupContext {
  return setContext(RADIO_GROUP_KEY, context);
}

export function getRadioGroupContext(): RadioGroupContext | undefined {
  return getContext<RadioGroupContext | undefined>(RADIO_GROUP_KEY);
}
