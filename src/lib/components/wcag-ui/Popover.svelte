<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { floating, useDisclosure, type Disclosure } from "./attachments";
  import { parsePlacement, type OverlayStrategy, type Placement } from "./core";

  type Elevation = 0 | 1 | 2 | 3 | 4 | 6 | 8;
  const ELEVATIONS: readonly Elevation[] = [0, 1, 2, 3, 4, 6, 8];

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    elevation?: Elevation;
    /** Pixels between the anchor and the popover. */
    gap?: number;
    /** From `createDisclosure()`. Its trigger toggles the popover and is what it anchors to. */
    disclosure?: Disclosure;
    /** Without a `disclosure`: an element that toggles the popover and is what it anchors to. */
    anchor?: HTMLElement | null;
    placement?: Placement;
    open?: boolean;
    /** "portal" skips the Popover API and portals the popover instead. For testing the fallback. */
    strategy?: OverlayStrategy;
    /** Names the popover. With one, it is exposed as a dialog. */
    label?: string;
    ref?: HTMLElement;
  };

  let {
    children,
    elevation = 8,
    gap = 4,
    disclosure,
    anchor = null,
    placement: rawPlacement = "bottom-start",
    open = $bindable(false),
    strategy,
    label,
    ref = $bindable(),
    id: idProp,
    class: className,
    ...restProps
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? `wcag-ui-popover-${uid}`);

  const placement = $derived(parsePlacement(rawPlacement));
  const safeElevation = $derived(ELEVATIONS.includes(elevation) ? elevation : 8);

  $effect(() => {
    if (placement !== String(rawPlacement).trim().toLowerCase()) {
      console.warn(`Invalid popover placement: "${rawPlacement}". Falling back to "bottom-start"`);
    }
    if (!ELEVATIONS.includes(elevation)) console.warn(`Invalid popover elevation: "${elevation}". Falling back to 8`);
  });

  const trigger = useDisclosure({
    disclosure: () => disclosure,
    anchor: () => anchor,
    target: {
      id: () => id,
      popup: () => (label ? "dialog" : undefined),
      open: () => open,
      setOpen: (value) => (open = value),
    },
  });

  const attachFloating = floating({
    open: () => open,
    setOpen: (value) => (open = value),
    anchor: () => trigger.anchor,
    placement: () => placement,
    gap: () => gap,
    strategy: () => strategy,
    isTrigger: (path) => trigger.disclosure.includes(path),
  });
</script>

<div
  bind:this={ref}
  {id}
  role={label ? "dialog" : undefined}
  aria-label={label}
  class={["wcag-ui-popover", `wcag-ui-popover--elevation-${safeElevation}`, className]}
  data-open={open || undefined}
  {@attach attachFloating}
  {...restProps}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-popover-z-index: 98;
    --wcag-ui-popover-border: none;
    --wcag-ui-popover-border-radius: .25rem;
    --wcag-ui-popover-bg-color: #fff;
    --wcag-ui-popover-transition-duration: .15s;
    --wcag-ui-popover-box-shadow: 0px 5px 5px -3px rgba(0,0,0,0.2), 0px 8px 10px 1px rgba(0,0,0,0.14), 0px 3px 14px 2px rgba(0,0,0,0.12);
    --wcag-ui-popover-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
    --wcag-ui-popover-font-size: 1rem;
    --wcag-ui-popover-font-color: #212121;
  }

  /* ── Base ── */
  .wcag-ui-popover {
    /* floating() positions it: by CSS anchor positioning, or with a transform. */
    position: fixed;
    inset: 0 auto auto 0;
    margin: 0;
    overflow: visible;
    z-index: var(--wcag-ui-popover-z-index);
    box-sizing: border-box;
    padding-block: .5rem;
    min-height: 1.5rem;
    border: var(--wcag-ui-popover-border);
    border-radius: var(--wcag-ui-popover-border-radius);
    background-color: var(--wcag-ui-popover-bg-color);
    box-shadow: var(--wcag-ui-popover-box-shadow);
    font-family: var(--wcag-ui-popover-font-family);
    font-size: var(--wcag-ui-popover-font-size);
    color: var(--wcag-ui-popover-font-color);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    will-change: transform;
    transition: opacity var(--wcag-ui-popover-transition-duration);
  }

  /* ── Variants ── */
  .wcag-ui-popover--elevation-0 {
    --wcag-ui-popover-border: 1px solid rgba(0,0,0,.15);
    --wcag-ui-popover-box-shadow: none;
  }

  .wcag-ui-popover--elevation-1 {
    --wcag-ui-popover-border: 1px solid rgba(0,0,0,.08);
    --wcag-ui-popover-box-shadow: 0px 2px 1px -1px rgba(0,0,0,0.2), 0px 1px 1px 0px rgba(0,0,0,0.14), 0px 1px 3px 0px rgba(0,0,0,0.12);
  }

  .wcag-ui-popover--elevation-2 {
    --wcag-ui-popover-border: 1px solid rgba(0,0,0,.04);
    --wcag-ui-popover-box-shadow: 0px 3px 1px -2px rgba(0,0,0,0.2), 0px 2px 2px 0px rgba(0,0,0,0.14), 0px 1px 5px 0px rgba(0,0,0,0.12);
  }

  .wcag-ui-popover--elevation-3 {
    --wcag-ui-popover-box-shadow: 0px 3px 3px -2px rgba(0,0,0,0.2), 0px 3px 4px 0px rgba(0,0,0,0.14), 0px 1px 8px 0px rgba(0,0,0,0.12);
  }

  .wcag-ui-popover--elevation-4 {
    --wcag-ui-popover-box-shadow: 0px 2px 4px -1px rgba(0,0,0,0.2), 0px 4px 5px 0px rgba(0,0,0,0.14), 0px 1px 10px 0px rgba(0,0,0,0.12);
  }

  .wcag-ui-popover--elevation-6 {
    --wcag-ui-popover-box-shadow: 0px 3px 5px -1px rgba(0,0,0,0.2), 0px 6px 10px 0px rgba(0,0,0,0.14), 0px 1px 18px 0px rgba(0,0,0,0.12);
  }

  .wcag-ui-popover--elevation-8 {
    --wcag-ui-popover-box-shadow: 0px 5px 5px -3px rgba(0,0,0,0.2), 0px 8px 10px 1px rgba(0,0,0,0.14), 0px 3px 14px 2px rgba(0,0,0,0.12);
  }

  /* ── States ── */
  .wcag-ui-popover[data-open] {
    opacity: 1;
    visibility: visible;
    pointer-events: initial;
  }

  @starting-style {
    .wcag-ui-popover[data-open] {
      opacity: 0;
    }
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-popover {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-popover {
      border: 1px solid CanvasText;
      box-shadow: none;
    }
  }
</style>
