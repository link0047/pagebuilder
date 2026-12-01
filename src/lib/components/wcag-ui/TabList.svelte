<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { navigation } from "./attachments";
  import { getTabState } from "./tabs-state.svelte";

  type HeadingLevel = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    heading?: string;
    headingLevel?: HeadingLevel;
  };

  let {
    children,
    heading,
    headingLevel = "h3",
    class: className,
    ...restProps
  }: Props = $props();

  const tabState = getTabState();
  const headingId = tabState.headingId;
  const config = $derived(tabState.config);

  // Arrow keys, Home and End move focus between the enabled tabs, and the tab that gets focus is selected.
  const attachNavigation = navigation({
    mode: "focus",
    orientation: "horizontal",
    wrap: true,
    items: (list) => [...list.querySelectorAll<HTMLElement>("[role='tab']:not([disabled])")],
    onMove: (tab) => tabState.selectTabElement(tab),
  });
</script>

{#if heading}
  <svelte:element this={headingLevel} id={headingId} class="wcag-ui-tabs__heading">
    {heading}
  </svelte:element>
{/if}

<div
  {...restProps}
  role="tablist"
  {@attach attachNavigation}
  aria-labelledby={heading ? headingId : undefined}
  class={[
    "wcag-ui-tabs__list",
    `wcag-ui-tabs__list--${config.variant}`,
    config.fullWidth && "wcag-ui-tabs__list--full-width",
    className,
  ]}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-tabs-line-color: #e4e4e7;
    --wcag-ui-tabs-enclosed-bg-color: #f4f4f5;
    /* Space between tabs */
    --wcag-ui-tabs-gap: 0;
  }

  /* ── Base ── */
  .wcag-ui-tabs__list {
    position: relative;
    display: flex;
    flex-flow: row wrap;
    gap: var(--wcag-ui-tabs-gap);
    width: fit-content;
    margin-bottom: -1px;
    z-index: 1;
  }

  /* ── Variants ── */
  .wcag-ui-tabs__list--underline {
    width: 100%;
  }

  /* The rule the selected tab sits on. Outlined has none: the panel's top border is that rule. */
  .wcag-ui-tabs__list--underline::before {
    content: "";
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    border-bottom: 1px solid var(--wcag-ui-tabs-line-color);
  }

  .wcag-ui-tabs__list--enclosed {
    padding: .25rem;
    border-radius: var(--wcag-ui-tabs-container-radius, .5rem);
    background-color: var(--wcag-ui-tabs-enclosed-bg-color);
  }

  /* ── Layouts ── */
  .wcag-ui-tabs__list--full-width {
    width: 100%;
  }
</style>
