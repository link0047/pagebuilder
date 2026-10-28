<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { floating, tooltipTrigger } from "./attachments";
  import { parsePlacement, type OverlayStrategy, type Placement } from "./core";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    /** Pixels between the anchor and the tooltip. */
    gap?: number;
    /** The element the tooltip describes. It opens on hover and keyboard focus. */
    anchor?: HTMLElement | null;
    placement?: Placement;
    open?: boolean;
    /** "portal" skips the Popover API and portals the tooltip instead. For testing the fallback. */
    strategy?: OverlayStrategy;
    ref?: HTMLElement;
  };

  let {
    children,
    gap = 4,
    anchor = null,
    placement: rawPlacement = "bottom-start",
    open = $bindable(false),
    strategy,
    ref = $bindable(),
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? `wcag-ui-tooltip-${uid}`);
  const placement = $derived(parsePlacement(rawPlacement));

  $effect(() => {
    if (placement !== String(rawPlacement).trim().toLowerCase()) {
      console.warn(`Invalid tooltip placement: "${rawPlacement}". Falling back to "bottom-start"`);
    }
  });

  const attachTrigger = tooltipTrigger({
    id: () => id,
    setOpen: (value) => (open = value),
    tooltip: () => ref,
  });

  // The anchor arrives as a prop, so the trigger is attached to it from here.
  $effect(() => (anchor ? attachTrigger(anchor) : undefined));

  const attachFloating = floating({
    open: () => open,
    setOpen: (value) => (open = value),
    anchor: () => anchor,
    placement: () => placement,
    gap: () => gap,
    strategy: () => strategy,
    isTrigger: (path) => (anchor ? path.includes(anchor) : false),
    returnFocus: false,
  });
</script>

<div
  bind:this={ref}
  {id}
  role="tooltip"
  class={["wcag-ui-tooltip", className]}
  data-open={open || undefined}
  {@attach attachFloating}
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-tooltip-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --wcag-ui-tooltip-bg-color: #3c4043;
    --wcag-ui-tooltip-font-size: .75rem;
    --wcag-ui-tooltip-font-color: #fff;
    --wcag-ui-tooltip-padding: .25rem .5rem;
    --wcag-ui-tooltip-border-radius: 0.1875rem;
    --wcag-ui-tooltip-max-width: 20rem;
    --wcag-ui-tooltip-transition-duration: .15s;
    --wcag-ui-tooltip-z-index: 219;
  }

  /* ── Base ── */
  .wcag-ui-tooltip {
    /* floating() positions it: by CSS anchor positioning, or with a transform. */
    position: fixed;
    inset: 0 auto auto 0;
    margin: 0;
    overflow: visible;
    z-index: var(--wcag-ui-tooltip-z-index);
    box-sizing: border-box;
    min-height: 1.5rem;
    max-width: min(var(--wcag-ui-tooltip-max-width), calc(100vw - 1rem));
    padding: var(--wcag-ui-tooltip-padding);
    border: 0;
    border-radius: var(--wcag-ui-tooltip-border-radius);
    background-color: var(--wcag-ui-tooltip-bg-color);
    font-family: var(--wcag-ui-tooltip-font-family);
    font-size: var(--wcag-ui-tooltip-font-size);
    line-height: 1.3;
    color: var(--wcag-ui-tooltip-font-color);
    overflow-wrap: anywhere;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    will-change: transform;
    transition: opacity var(--wcag-ui-tooltip-transition-duration);
  }

  /* ── States ── */
  /* display is set only while open: a closed popover must stay display:none */
  .wcag-ui-tooltip[data-open] {
    display: inline-flex;
    align-items: center;
    opacity: 1;
    visibility: visible;
    pointer-events: initial;
  }

  @starting-style {
    .wcag-ui-tooltip[data-open] {
      opacity: 0;
    }
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-tooltip {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-tooltip {
      border: 1px solid CanvasText;
      background-color: Canvas;
      color: CanvasText;
    }
  }
</style>
