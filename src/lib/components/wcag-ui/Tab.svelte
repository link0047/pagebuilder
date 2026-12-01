<script lang="ts">
  import { type Snippet, onMount, untrack } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { getTabState } from "./tabs-state.svelte";

  export type Props = Omit<HTMLButtonAttributes, "value" | "children"> & {
    children?: Snippet;
    /** Identifies the tab for `bind:value`; the TabPanel with the same `value` belongs to it. */
    value: string;
  };

  let {
    children,
    value: valueProp,
    class: className,
    onclick,
    ...restProps
  }: Props = $props();

  let ref: HTMLButtonElement;

  const tabState = getTabState();
  const { id, value, registered } = untrack(() => tabState.addTab(valueProp));
  const panelId = $derived(tabState.getPanelIdForTab(value));
  const isSelected = $derived(tabState.isTabSelected(value));
  const config = $derived(tabState.config);

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event);
    if (!event.defaultPrevented) tabState.setSelectedTab(value);
  }

  // Hands the button to the tab state (for keyboard focus) and drops the tab on removal.
  onMount(() => {
    tabState.registerTabElement(id, ref);
    return () => {
      if (registered) tabState.removeTab(id);
    };
  });
</script>

<button
  {...restProps}
  bind:this={ref}
  {id}
  type="button"
  role="tab"
  class={[
    "wcag-ui-tabs__tab",
    `wcag-ui-tabs__tab--${config.variant}`,
    config.size !== "md" && `wcag-ui-tabs__tab--size-${config.size}`,
    config.shape !== "default" && `wcag-ui-tabs__tab--shape-${config.shape}`,
    config.color !== "default" && `wcag-ui-tabs__tab--color-${config.color}`,
    config.fullWidth && "wcag-ui-tabs__tab--full-width",
    className,
  ]}
  tabindex={isSelected ? 0 : -1}
  aria-selected={isSelected}
  aria-controls={panelId}
  onclick={handleClick}
>
  {@render children?.()}
</button>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-tabs-tab-color: #52525b;
    --wcag-ui-tabs-tab-selected-color: #212121;
    --wcag-ui-tabs-tab-selected-bg-color: transparent;
    --wcag-ui-tabs-tab-hover-bg-color: #eee;
    --wcag-ui-tabs-tab-height: 2.5rem;
    --wcag-ui-tabs-outline-color: #c5c5cb;
    --wcag-ui-tabs-focus-color: var(--wcag-ui-focus-color, #007acc);
  }

  /* ── Base ── */
  .wcag-ui-tabs__tab {
    position: relative;
    display: inline-flex;
    box-sizing: border-box;
    margin: 0;
    padding-inline: .75rem;
    align-items: center;
    justify-content: center;
    font-family: var(--wcag-ui-tabs-font-family, var(--wcag-ui-font-family, system-ui, sans-serif));
    font-size: .875rem;
    font-weight: 400;
    height: var(--wcag-ui-tabs-tab-height);
    color: var(--wcag-ui-tabs-tab-color);
    border: 1px solid transparent;
    border-radius: .25rem;
    background-color: transparent;
    cursor: pointer;
  }

  /* ── Variants ── */
  /* These only choose the selected look; States applies it. */
  .wcag-ui-tabs__tab--enclosed {
    --wcag-ui-tabs-tab-selected-bg-color: #fff;
  }

  .wcag-ui-tabs__tab--outlined {
    --wcag-ui-tabs-tab-selected-bg-color: #fff;
  }

  .wcag-ui-tabs__tab--filled {
    --wcag-ui-tabs-tab-selected-bg-color: #f4f4f5;
  }

  /* ── Colors ── */
  .wcag-ui-tabs__tab--color-primary {
    --wcag-ui-tabs-tab-selected-color: #2563eb;
  }

  /* ── Sizes ── */
  .wcag-ui-tabs__tab--size-sm {
    --wcag-ui-tabs-tab-height: 2rem;
  }

  .wcag-ui-tabs__tab--size-lg {
    --wcag-ui-tabs-tab-height: 3rem;
  }

  /* ── Shapes ── */
  .wcag-ui-tabs__tab--shape-square {
    border-radius: 0;
  }

  .wcag-ui-tabs__tab--shape-pill {
    border-radius: 9999px;
  }

  /* ── Layouts ── */
  .wcag-ui-tabs__tab--full-width {
    flex: 1;
  }

  /* ── States ── */
  .wcag-ui-tabs__tab[aria-selected="true"] {
    color: var(--wcag-ui-tabs-tab-selected-color);
    font-weight: 600;
  }

  .wcag-ui-tabs__tab--underline[aria-selected="true"]::before {
    content: "";
    position: absolute;
    bottom: -1px;
    left: 0;
    z-index: 10;
    height: 2px;
    width: 100%;
    background-color: var(--wcag-ui-tabs-tab-selected-color);
  }

  .wcag-ui-tabs__tab--enclosed[aria-selected="true"],
  .wcag-ui-tabs__tab--filled[aria-selected="true"] {
    background-color: var(--wcag-ui-tabs-tab-selected-bg-color);
    box-shadow: 0 1px 2px color-mix(in srgb, #18181b 10%, transparent), 0 0 1px color-mix(in srgb, #18181b 20%, transparent);
  }

  /* Opens into the panel below: no bottom border, square bottom corners */
  .wcag-ui-tabs__tab--outlined[aria-selected="true"] {
    border: 1px solid var(--wcag-ui-tabs-outline-color);
    border-bottom: none;
    margin-bottom: -1px;
    background-color: var(--wcag-ui-tabs-tab-selected-bg-color);
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
    z-index: 2;
  }

  /* A full pill makes no sense for a tab that joins the panel: use the panel's corner radius instead */
  .wcag-ui-tabs__tab--outlined.wcag-ui-tabs__tab--shape-pill[aria-selected="true"] {
    border-top-left-radius: var(--wcag-ui-tabs-panel-radius, .5rem);
    border-top-right-radius: var(--wcag-ui-tabs-panel-radius, .5rem);
  }

  /* Unselected tabs sit above the panel's top border, so the hover background must not paint over it */
  .wcag-ui-tabs__tab--outlined:not([aria-selected="true"]) {
    background-clip: padding-box;
  }

  /* Pill tabs keep all four rounded corners, so they float just above the line */
  .wcag-ui-tabs__tab--outlined:not([aria-selected="true"], .wcag-ui-tabs__tab--shape-pill) {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }

  .wcag-ui-tabs__tab:not([aria-selected="true"], :disabled):hover {
    background-color: var(--wcag-ui-tabs-tab-hover-bg-color);
  }

  .wcag-ui-tabs__tab:disabled {
    opacity: .5;
    cursor: not-allowed;
  }

  .wcag-ui-tabs__tab:focus-visible {
    outline: 2px solid var(--wcag-ui-tabs-focus-color);
    outline-offset: -2px;
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Backgrounds are forced away, so mark the selected tab with a system color instead */
    .wcag-ui-tabs__tab--underline[aria-selected="true"]::before {
      background-color: Highlight;
    }

    .wcag-ui-tabs__tab[aria-selected="true"] {
      border-color: Highlight;
    }
  }
</style>
