<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  type Orientation = "horizontal" | "vertical";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    orientation?: Orientation;
    /** Purely visual divider: hidden from assistive technology. */
    decorative?: boolean;
    /** Space around the line (CSS length). */
    gap?: string;
    color?: string;
    /** Length of the line along its axis (CSS length). */
    length?: string;
  };

  let {
    orientation = "horizontal",
    decorative = false,
    gap,
    color,
    length,
    class: className,
    ...restProps
  }: Props = $props();

  let vertical = $derived(orientation === "vertical");
</script>

<!-- <hr> for horizontal, <div role="separator"> for vertical -->
<svelte:element
  this={vertical ? "div" : "hr"}
  {...restProps}
  role={decorative ? "none" : vertical ? "separator" : undefined}
  aria-orientation={!decorative && vertical ? "vertical" : undefined}
  class={["wcag-ui-separator", vertical && "wcag-ui-separator--vertical", className]}
  style:--wcag-ui-separator-gap={gap}
  style:--wcag-ui-separator-color={color}
  style:--wcag-ui-separator-length={length}
/>

<style>
  /* ── Variables ── */
  .wcag-ui-separator {
    --wcag-ui-separator-color: #767680;
    --wcag-ui-separator-gap: 0;
    --wcag-ui-separator-length: 100%;
    --wcag-ui-separator-thickness: 0.0625rem;
  }

  /* ── Base ── */
  .wcag-ui-separator {
    box-sizing: border-box;
    width: var(--wcag-ui-separator-length);
    height: 0;
    margin-block: var(--wcag-ui-separator-gap);
    margin-inline: auto;
    padding: 0;
    border: 0;
    /* A border (not a background) stays visible in forced-colors mode */
    border-block-start: var(--wcag-ui-separator-thickness) solid var(--wcag-ui-separator-color);
  }

  /* ── Variants ── */
  .wcag-ui-separator--vertical {
    --wcag-ui-separator-length: auto;

    align-self: stretch;
    width: 0;
    height: var(--wcag-ui-separator-length);
    min-height: 1em;
    margin-block: 0;
    margin-inline: var(--wcag-ui-separator-gap);
    border-block-start: 0;
    border-inline-start: var(--wcag-ui-separator-thickness) solid var(--wcag-ui-separator-color);
  }
</style>
