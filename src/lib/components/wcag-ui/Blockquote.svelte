<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { isNamedValue, rawValue } from "./utils";

  type Tag = "blockquote" | "q" | "figure";
  type Size = "sm" | "md" | "lg";
  type Weight = "normal" | "medium" | "semibold" | "bold";
  type Alignment = "left" | "center" | "right";

  export type Props = HTMLAttributes<HTMLElement> & {
    tag?: Tag;
    size?: Size | (string & {});
    weight?: Weight | (string & {});
    color?: string;
    alignment?: Alignment;
    border?: boolean;
    italic?: boolean;
    bg?: boolean;
    children?: Snippet;
  };

  let {
    tag = "blockquote",
    size = "md",
    weight,
    color,
    alignment = "left",
    border = true,
    italic = true,
    bg = false,
    children,
    class: className,
    ...restProps
  }: Props = $props();

  const sizeNames = ["sm", "md", "lg"];
  const weightNames = ["normal", "medium", "semibold", "bold"];
</script>

<svelte:element
  this={tag}
  {...restProps}
  class={[
    "wcag-ui-blockquote",
    `wcag-ui-blockquote--${tag}`,
    isNamedValue(size, sizeNames) && `wcag-ui-blockquote--size-${size}`,
    isNamedValue(weight, weightNames) && `wcag-ui-blockquote--weight-${weight}`,
    alignment !== "left" && `wcag-ui-blockquote--align-${alignment}`,
    italic && "wcag-ui-blockquote--italic",
    border && "wcag-ui-blockquote--border",
    bg && "wcag-ui-blockquote--bg",
    className,
  ]}
  style:--wcag-ui-blockquote-font-size={rawValue(size, sizeNames)}
  style:--wcag-ui-blockquote-font-weight={rawValue(weight, weightNames)}
  style:--wcag-ui-blockquote-color={color}
>
  {@render children?.()}
</svelte:element>

<style>
  /* ── Variables ── */
  .wcag-ui-blockquote {
    --wcag-ui-blockquote-color: #212121;
    --wcag-ui-blockquote-accent-color: #bbb;
    --wcag-ui-blockquote-font-size: 1rem;
    --wcag-ui-blockquote-font-weight: 500;
    --wcag-ui-blockquote-alignment: left;
    --wcag-ui-blockquote-margin-block: 1rem;
    --wcag-ui-blockquote-margin-inline: 0;
    --wcag-ui-blockquote-padding: 1rem;
    --wcag-ui-blockquote-font-family: var(--wcag-ui-font-family, system-ui, sans-serif);
  }

  /* ── Base ── */
  .wcag-ui-blockquote {
    margin-block: var(--wcag-ui-blockquote-margin-block);
    margin-inline: var(--wcag-ui-blockquote-margin-inline);
    padding: var(--wcag-ui-blockquote-padding);
    font-family: var(--wcag-ui-blockquote-font-family);
    font-size: var(--wcag-ui-blockquote-font-size);
    font-weight: var(--wcag-ui-blockquote-font-weight);
    color: var(--wcag-ui-blockquote-color);
    text-align: var(--wcag-ui-blockquote-alignment);
  }

  /* ── Variants ── */
  /* <q> is inline: no block spacing, padding or border */
  .wcag-ui-blockquote--q {
    margin: 0;
    padding: 0;
    border: 0;
  }

  .wcag-ui-blockquote--italic {
    font-style: italic;
  }

  .wcag-ui-blockquote--weight-normal   { --wcag-ui-blockquote-font-weight: 400; }

  .wcag-ui-blockquote--weight-medium   { --wcag-ui-blockquote-font-weight: 500; }

  .wcag-ui-blockquote--weight-semibold { --wcag-ui-blockquote-font-weight: 600; }

  .wcag-ui-blockquote--weight-bold     { --wcag-ui-blockquote-font-weight: 700; }

  .wcag-ui-blockquote--border {
    border-inline-start: .25rem solid var(--wcag-ui-blockquote-accent-color);
  }

  .wcag-ui-blockquote--bg {
    background-color: oklch(98.5% .002 247.839);
  }

  /* Higher specificity than --border, so <q> never gets the bar */
  .wcag-ui-blockquote--q.wcag-ui-blockquote--border {
    border: 0;
  }

  /* ── Sizes ── */
  .wcag-ui-blockquote--size-sm { --wcag-ui-blockquote-font-size: .875rem; }

  .wcag-ui-blockquote--size-md { --wcag-ui-blockquote-font-size: 1rem; }

  .wcag-ui-blockquote--size-lg { --wcag-ui-blockquote-font-size: 1.125rem; }

  /* ── Layouts ── */
  .wcag-ui-blockquote--align-center { --wcag-ui-blockquote-alignment: center; }

  .wcag-ui-blockquote--align-right  { --wcag-ui-blockquote-alignment: right; }
</style>
