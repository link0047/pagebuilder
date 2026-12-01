<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { isNamedValue, rawValue } from "./utils";

  type Tag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  type Weight = "normal" | "medium" | "semibold" | "bold" | "extrabold";
  type Size = "xs" | "sm" | "md" | "lg";
  type Alignment = "left" | "center" | "right";

  export type Props = HTMLAttributes<HTMLHeadingElement> & {
    tag?: Tag;
    size?: Size | (string & {});
    weight?: Weight | (string & {});
    alignment?: Alignment;
    color?: string;
    /** Hides the heading visually; screen readers still read it. */
    visuallyHidden?: boolean;
    children?: Snippet;
  };

  let {
    tag = "h2",
    size,
    weight,
    alignment = "left",
    color,
    visuallyHidden = false,
    children,
    class: className,
    ...restProps
  }: Props = $props();

  const sizeNames = ["xs", "sm", "md", "lg"];
  const weightNames = ["normal", "medium", "semibold", "bold", "extrabold"];
</script>

<svelte:element
  this={tag}
  {...restProps}
  class={[
    "wcag-ui-heading",
    `wcag-ui-heading--${tag}`,
    isNamedValue(size, sizeNames) && `wcag-ui-heading--size-${size}`,
    isNamedValue(weight, weightNames) && `wcag-ui-heading--weight-${weight}`,
    alignment !== "left" && `wcag-ui-heading--align-${alignment}`,
    visuallyHidden && "wcag-ui-heading--visually-hidden",
    className,
  ]}
  style:--wcag-ui-heading-font-size={rawValue(size, sizeNames)}
  style:--wcag-ui-heading-font-weight={rawValue(weight, weightNames)}
  style:--wcag-ui-heading-color={color}
>
  {@render children?.()}
</svelte:element>

<style>
  /* ── Variables ── */
  .wcag-ui-heading {
    --wcag-ui-heading-font-size: 2.5rem;
    --wcag-ui-heading-font-weight: 400;
    --wcag-ui-heading-letter-spacing: normal;
    --wcag-ui-heading-color: inherit;
    --wcag-ui-heading-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
  }

  /* ── Base ── */
  .wcag-ui-heading {
    margin: 0;
    color: var(--wcag-ui-heading-color);
    font-family: var(--wcag-ui-heading-font-family);
    font-size: var(--wcag-ui-heading-font-size);
    font-weight: var(--wcag-ui-heading-font-weight);
    letter-spacing: var(--wcag-ui-heading-letter-spacing);
  }

  /* ── Variants ── */
  .wcag-ui-heading--h1 {
    --wcag-ui-heading-font-size: 3rem;
    --wcag-ui-heading-font-weight: 400;
    --wcag-ui-heading-letter-spacing: -0.01562em;
  }

  .wcag-ui-heading--h2 {
    --wcag-ui-heading-font-size: 2.5rem;
    --wcag-ui-heading-font-weight: 400;
    --wcag-ui-heading-letter-spacing: -0.00833em;
  }

  .wcag-ui-heading--h3 {
    --wcag-ui-heading-font-size: 2.25rem;
    --wcag-ui-heading-font-weight: 500;
    --wcag-ui-heading-letter-spacing: 0em;
  }

  .wcag-ui-heading--h4 {
    --wcag-ui-heading-font-size: 2rem;
    --wcag-ui-heading-font-weight: 500;
    --wcag-ui-heading-letter-spacing: 0.00735em;
  }

  .wcag-ui-heading--h5 {
    --wcag-ui-heading-font-size: 1.75rem;
    --wcag-ui-heading-font-weight: 600;
    --wcag-ui-heading-letter-spacing: 0em;
  }

  .wcag-ui-heading--h6 {
    --wcag-ui-heading-font-size: 1.5rem;
    --wcag-ui-heading-font-weight: 600;
    --wcag-ui-heading-letter-spacing: 0.0075em;
  }

  .wcag-ui-heading--weight-normal    { --wcag-ui-heading-font-weight: 400; }

  .wcag-ui-heading--weight-medium    { --wcag-ui-heading-font-weight: 500; }

  .wcag-ui-heading--weight-semibold  { --wcag-ui-heading-font-weight: 600; }

  .wcag-ui-heading--weight-bold      { --wcag-ui-heading-font-weight: 700; }

  .wcag-ui-heading--weight-extrabold { --wcag-ui-heading-font-weight: 800; }

  /* ── Sizes ── */
  .wcag-ui-heading--size-xs { --wcag-ui-heading-font-size: 1rem; }

  .wcag-ui-heading--size-sm { --wcag-ui-heading-font-size: 1.25rem; }

  .wcag-ui-heading--size-md { --wcag-ui-heading-font-size: 2.5rem; }

  .wcag-ui-heading--size-lg { --wcag-ui-heading-font-size: 4rem; }

  /* ── Layouts ── */
  .wcag-ui-heading--align-center { text-align: center; }

  .wcag-ui-heading--align-right  { text-align: right; }

  /* ── States ── */
  .wcag-ui-heading--visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
</style>
