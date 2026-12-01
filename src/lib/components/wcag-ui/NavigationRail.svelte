<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    children: Snippet;
    end?: Snippet;
  };

  let {
    children,
    end,
    class: className,
    "aria-label": ariaLabel = "Main",
    ...restProps
  }: Props = $props();
</script>

<nav
  class={["wcag-ui-navigation-rail", className]}
  aria-label={ariaLabel}
  {...restProps}
>
  <div class="wcag-ui-navigation-rail__start">
    {@render children()}
  </div>
  {#if end}
    <div class="wcag-ui-navigation-rail__end">
      {@render end()}
    </div>
  {/if}
</nav>

<style>
  /* ── Variables ── */
  :root {
    /* Base dimensions */
    --wcag-ui-navigation-rail-width: 4.5rem;
    --wcag-ui-navigation-rail-padding-block: .5rem;
    --wcag-ui-navigation-rail-padding-inline: .25rem;
    --wcag-ui-navigation-rail-gap: .5rem;
    --wcag-ui-navigation-rail-section-gap: .5rem;

    /* Colors */
    --wcag-ui-navigation-rail-bg-color: #fff;

    /* Border styles */
    --wcag-ui-navigation-rail-border-width: 1px;
    --wcag-ui-navigation-rail-border-style: solid;
    --wcag-ui-navigation-rail-border-color: hsl(30 3.3% 11.8% / .15);

    /* Layout */
    --wcag-ui-navigation-rail-grid-area: rail;
  }

  /* ── Base ── */
  .wcag-ui-navigation-rail {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: var(--wcag-ui-navigation-rail-gap);
    grid-area: var(--wcag-ui-navigation-rail-grid-area);
    width: var(--wcag-ui-navigation-rail-width);
    height: 100%;
    padding-block: var(--wcag-ui-navigation-rail-padding-block);
    padding-inline: var(--wcag-ui-navigation-rail-padding-inline);
    background-color: var(--wcag-ui-navigation-rail-bg-color);
    border-right: var(--wcag-ui-navigation-rail-border-width) var(--wcag-ui-navigation-rail-border-style) var(--wcag-ui-navigation-rail-border-color);
  }

  /* ── Elements ── */
  .wcag-ui-navigation-rail__start,
  .wcag-ui-navigation-rail__end {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--wcag-ui-navigation-rail-section-gap);
  }

  /* ── Accessibility ── */
  @media (prefers-contrast: more) {
    .wcag-ui-navigation-rail {
      --wcag-ui-navigation-rail-border-color: #000;
      --wcag-ui-navigation-rail-border-width: 2px;
    }
  }
</style>
