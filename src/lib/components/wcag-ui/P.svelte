<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { isNamedValue, rawValue } from "./utils";

  type Size = "xs" | "sm" | "md" | "lg";
  type Weight = "normal" | "medium" | "semibold" | "bold";
  type Leading = "tight" | "normal" | "relaxed";
  type Alignment = "left" | "center" | "right";
  type Whitespace = "normal" | "pre" | "nowrap";
  /** How lines break. balance evens line lengths (short text), pretty avoids a lone last word, stable keeps lines from reflowing while editing. */
  export type TextWrap = "wrap" | "nowrap" | "balance" | "pretty" | "stable";

  export type Props = HTMLAttributes<HTMLParagraphElement> & {
    size?: Size | (string & {});
    weight?: Weight | (string & {});
    leading?: Leading;
    alignment?: Alignment;
    color?: string;
    whitespace?: Whitespace;
    textWrap?: TextWrap;
    children?: Snippet;
  };

  let {
    size = "md",
    weight = "normal",
    leading = "normal",
    alignment = "left",
    color,
    whitespace = "normal",
    textWrap = "wrap",
    children,
    class: className,
    ...restProps
  }: Props = $props();

  const sizeNames = ["xs", "sm", "md", "lg"];
  const weightNames = ["normal", "medium", "semibold", "bold"];
</script>

<p
  {...restProps}
  class={[
    "wcag-ui-p",
    isNamedValue(size, sizeNames) && `wcag-ui-p--size-${size}`,
    isNamedValue(weight, weightNames) && `wcag-ui-p--weight-${weight}`,
    `wcag-ui-p--leading-${leading}`,
    `wcag-ui-p--alignment-${alignment}`,
    `wcag-ui-p--whitespace-${whitespace}`,
    className,
  ]}
  style:--wcag-ui-p-font-size={rawValue(size, sizeNames)}
  style:--wcag-ui-p-font-weight={rawValue(weight, weightNames)}
  style:--wcag-ui-p-color={color}
  style:--wcag-ui-p-text-wrap={textWrap}
>
  {@render children?.()}
</p>

<style>
  /* ── Variables ── */
  .wcag-ui-p {
    --wcag-ui-p-font-size: 1rem;
    --wcag-ui-p-font-weight: 400;
    --wcag-ui-p-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    --wcag-ui-p-line-height: 1.5;
    --wcag-ui-p-letter-spacing: 0.00938em;
    --wcag-ui-p-color: inherit;
    --wcag-ui-p-text-wrap: wrap;
  }

  /* ── Base ── */
  .wcag-ui-p {
    margin-block-start: 0;
    margin-block-end: .5rem;
    color: var(--wcag-ui-p-color);
    font-family: var(--wcag-ui-p-font-family);
    font-weight: var(--wcag-ui-p-font-weight);
    font-size: var(--wcag-ui-p-font-size);
    line-height: var(--wcag-ui-p-line-height);
    letter-spacing: var(--wcag-ui-p-letter-spacing);
    text-wrap: var(--wcag-ui-p-text-wrap);
  }

  /* ── Variants ── */
  .wcag-ui-p--leading-tight   { --wcag-ui-p-line-height: 1.25; }

  .wcag-ui-p--leading-normal  { --wcag-ui-p-line-height: 1.5; }

  .wcag-ui-p--leading-relaxed { --wcag-ui-p-line-height: 1.75; }

  .wcag-ui-p--weight-normal   { --wcag-ui-p-font-weight: 400; }

  .wcag-ui-p--weight-medium   { --wcag-ui-p-font-weight: 500; }

  .wcag-ui-p--weight-semibold { --wcag-ui-p-font-weight: 600; }

  .wcag-ui-p--weight-bold     { --wcag-ui-p-font-weight: 700; }

  .wcag-ui-p--whitespace-normal { white-space: normal; }

  .wcag-ui-p--whitespace-pre    { white-space: pre; }

  .wcag-ui-p--whitespace-nowrap { white-space: nowrap; }

  /* ── Sizes ── */
  .wcag-ui-p--size-xs { --wcag-ui-p-font-size: .75rem; }

  .wcag-ui-p--size-sm { --wcag-ui-p-font-size: .875rem; }

  .wcag-ui-p--size-md { --wcag-ui-p-font-size: 1rem; }

  .wcag-ui-p--size-lg { --wcag-ui-p-font-size: 1.125rem; }

  /* ── Layouts ── */
  .wcag-ui-p--alignment-left   { text-align: left; }

  .wcag-ui-p--alignment-center { text-align: center; }

  .wcag-ui-p--alignment-right  { text-align: right; }
</style>
