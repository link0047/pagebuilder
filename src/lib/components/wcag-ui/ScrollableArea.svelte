<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    /** flex-grow, for use in a flex column. `true` is 1 and `false` is 0. */
    grow?: boolean | 1 | 0;
    /**
     * Names the area. With a label it becomes a focusable region, so keyboard users can
     * scroll it. Without one it stays a plain scroller (fine when it contains focusable content).
     */
    label?: string;
  };

  let {
    children,
    grow = 1,
    label,
    class: className,
    style,
    ...restProps
  }: Props = $props();

  const growValue = $derived(typeof grow === "boolean" ? (grow ? 1 : 0) : grow);
</script>

<!-- A labelled region is focusable on purpose: it is how keyboard users scroll it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  {...restProps}
  role={label ? "region" : undefined}
  aria-label={label}
  tabindex={label ? 0 : undefined}
  class={["wcag-ui-scrollable-area", className]}
  style:--wcag-ui-scrollable-area-grow={growValue}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-scrollable-area-scrollbar-color: hsla(30, 3.3%, 11.8%, 0.35);
    --wcag-ui-scrollable-area-focus-color: #0062d1;
  }

  /* ── Base ── */
  .wcag-ui-scrollable-area {
    flex-grow: var(--wcag-ui-scrollable-area-grow, 1);
    /* A flex item won't shrink below its content, so without this it never scrolls. */
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--wcag-ui-scrollable-area-scrollbar-color) transparent;
  }

  /* ── States ── */
  .wcag-ui-scrollable-area:focus-visible {
    outline: 2px solid var(--wcag-ui-scrollable-area-focus-color);
    outline-offset: -2px;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: no-preference) {
    .wcag-ui-scrollable-area {
      scroll-behavior: smooth;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-scrollable-area {
      scrollbar-color: auto;
    }
  }
</style>
