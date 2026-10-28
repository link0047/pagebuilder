<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { isNamedValue, rawValue } from "./utils";

  type Size = "sm" | "md" | "lg";
  type Weight = "normal" | "medium" | "semibold" | "bold";

  export type Props = HTMLAttributes<HTMLSpanElement> & {
    size?: Size | (string & {});
    weight?: Weight | (string & {});
    italic?: boolean;
    underline?: boolean;
    color?: string;
    truncate?: boolean;
    children?: Snippet;
  };

  let {
    size,
    weight,
    italic = false,
    underline = false,
    color,
    truncate = false,
    children,
    class: className,
    ...restProps
  }: Props = $props();

  const sizeNames = ["sm", "md", "lg"];
  const weightNames = ["normal", "medium", "semibold", "bold"];
</script>

<span
  {...restProps}
  class={[
    "wcag-ui-text",
    isNamedValue(size, sizeNames) && `wcag-ui-text--size-${size}`,
    isNamedValue(weight, weightNames) && `wcag-ui-text--weight-${weight}`,
    italic && "wcag-ui-text--italic",
    underline && "wcag-ui-text--underline",
    truncate && "wcag-ui-text--truncate",
    className,
  ]}
  style:--wcag-ui-text-font-size={rawValue(size, sizeNames)}
  style:--wcag-ui-text-font-weight={rawValue(weight, weightNames)}
  style:--wcag-ui-text-color={color}
>
  {@render children?.()}
</span>

<style>
  /* ── Variables ── */
  .wcag-ui-text {
    --wcag-ui-text-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
    --wcag-ui-text-font-size: inherit;
    --wcag-ui-text-font-weight: inherit;
    --wcag-ui-text-color: inherit;
    --wcag-ui-text-line-height: 1.5;
    --wcag-ui-text-letter-spacing: normal;
  }

  /* ── Base ── */
  .wcag-ui-text {
    font-family: var(--wcag-ui-text-font-family);
    font-size: var(--wcag-ui-text-font-size);
    font-weight: var(--wcag-ui-text-font-weight);
    line-height: var(--wcag-ui-text-line-height);
    letter-spacing: var(--wcag-ui-text-letter-spacing);
    color: var(--wcag-ui-text-color);
  }

  /* ── Variants ── */
  .wcag-ui-text--weight-normal   { --wcag-ui-text-font-weight: 400; }

  .wcag-ui-text--weight-medium   { --wcag-ui-text-font-weight: 500; }

  .wcag-ui-text--weight-semibold { --wcag-ui-text-font-weight: 600; }

  .wcag-ui-text--weight-bold     { --wcag-ui-text-font-weight: 700; }

  .wcag-ui-text--italic { font-style: italic; }

  .wcag-ui-text--underline { text-decoration: underline; }

  .wcag-ui-text--truncate {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
  }

  /* ── Sizes ── */
  .wcag-ui-text--size-sm { --wcag-ui-text-font-size: 0.875rem; }

  .wcag-ui-text--size-md { --wcag-ui-text-font-size: 1rem; }

  .wcag-ui-text--size-lg { --wcag-ui-text-font-size: 1.125rem; }
</style>
