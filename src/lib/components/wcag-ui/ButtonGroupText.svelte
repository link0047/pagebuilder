<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    children?: Snippet;
    /** Use "label" with `for` when the text names a control in the same group. */
    tag?: "span" | "div" | "label";
    /** With `tag="label"`. */
    for?: string;
  };

  let { children, tag = "span", class: className, ...restProps }: Props = $props();
</script>

<svelte:element this={tag} {...restProps} class={["wcag-ui-button-group-text", className]}>
  {@render children?.()}
</svelte:element>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-button-group-text-color: var(--wcag-ui-neutral-color, #333335);
    --wcag-ui-button-group-text-bg-color: #f4f4f5;
    --wcag-ui-button-group-text-border-color: #66676a;
    --wcag-ui-button-group-text-padding-inline: .75rem;
  }

  /* ── Base ── */
  /* Sized and rounded like the Buttons beside it */
  .wcag-ui-button-group-text {
    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--wcag-ui-button-height, 2.5rem);
    padding-inline: var(--wcag-ui-button-group-text-padding-inline);
    border: var(--wcag-ui-button-border-width, 1px) var(--wcag-ui-button-border-style, solid) var(--wcag-ui-button-group-text-border-color);
    border-radius: var(--wcag-ui-button-border-radius, .5rem);
    background-color: var(--wcag-ui-button-group-text-bg-color);
    color: var(--wcag-ui-button-group-text-color);
    font-family: var(--wcag-ui-button-font-family, system-ui, sans-serif);
    font-size: var(--wcag-ui-button-font-size, .875rem);
    font-weight: var(--wcag-ui-button-font-weight, 500);
    white-space: nowrap;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .wcag-ui-button-group-text {
      border-width: 2px;
      border-color: ButtonBorder;
      color: ButtonText;
      background-color: ButtonFace;
    }
  }
</style>
