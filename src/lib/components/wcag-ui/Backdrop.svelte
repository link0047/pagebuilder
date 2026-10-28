<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = HTMLAttributes<HTMLDivElement> & {
    open?: boolean;
  };

  let {
    open = false,
    class: className,
    ...restProps
  }: Props = $props();
</script>

<div
  aria-hidden="true"
  class={["wcag-ui-backdrop", open && "wcag-ui-backdrop--open", className]}
  {...restProps}
></div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-backdrop-z-index: 518;
    --wcag-ui-backdrop-color: rgba(0, 0, 0, 0.7);
    --wcag-ui-backdrop-transition-duration: .25s;
  }

  /* ── Base ── */
  .wcag-ui-backdrop {
    position: fixed;
    z-index: var(--wcag-ui-backdrop-z-index, 1);
    inset: 0;
    display: block;
    background-color: var(--wcag-ui-backdrop-color);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    backface-visibility: hidden;
    will-change: opacity;
    transform: translate3d(0, 0, 0);
    transition:
      opacity var(--wcag-ui-backdrop-transition-duration) ease-in-out,
      visibility 0s linear var(--wcag-ui-backdrop-transition-duration);
  }

  /* ── States ── */
  .wcag-ui-backdrop--open {
    opacity: 1;
    visibility: visible;
    pointer-events: initial;
    transition:
      opacity var(--wcag-ui-backdrop-transition-duration) ease-in-out,
      visibility 0s linear 0s;
  }

  /* ── Accessibility ── */
  @media (prefers-reduced-motion: reduce) {
    .wcag-ui-backdrop,
    .wcag-ui-backdrop--open {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .wcag-ui-backdrop {
      background-color: Canvas;
      opacity: 0.8;
    }

    .wcag-ui-backdrop:not(.wcag-ui-backdrop--open) {
      opacity: 0;
    }
  }
</style>
