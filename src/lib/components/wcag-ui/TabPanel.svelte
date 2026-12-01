<script lang="ts">
  import { type Snippet, onMount, untrack } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { getTabState } from "./tabs-state.svelte";

  export type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: Snippet;
    /** The `value` of the Tab this panel belongs to. */
    value: string;
  };

  let { children, value, class: className, ...restProps }: Props = $props();

  const tabState = getTabState();
  const config = $derived(tabState.config);
  const panelId = untrack(() => tabState.addPanel(value));

  const tab = $derived(tabState.getTabForPanel(panelId));
  const isSelected = $derived(tab !== undefined && tabState.isTabSelected(tab.value));

  onMount(() => () => tabState.removePanel(panelId));
</script>

<div
  {...restProps}
  id={panelId}
  class={[
    "wcag-ui-tabs__panel",
    config.variant === "outlined" && "wcag-ui-tabs__panel--outlined",
    config.variant === "outlined" && tabState.isFirstTabSelected && "wcag-ui-tabs__panel--flush-start",
    config.variant === "underline" && "wcag-ui-tabs__panel--underline",
    className,
  ]}
  role="tabpanel"
  aria-labelledby={tab?.id}
  tabindex="0"
  hidden={!isSelected}
>
  {@render children?.()}
</div>

<style>
  /* ── Variables ── */
  :root {
    --wcag-ui-tabs-panel-padding-inline: .5rem;
    --wcag-ui-tabs-panel-padding-block: .5rem;
  }

  /* ── Base ── */
  .wcag-ui-tabs__panel {
    box-sizing: border-box;
    padding-inline: var(--wcag-ui-tabs-panel-padding-inline);
    padding-block: var(--wcag-ui-tabs-panel-padding-block);
  }

  /* ── Variants ── */
  /* The top border is the rule the tabs sit on (the list overlaps it by 1px) */
  .wcag-ui-tabs__panel--outlined {
    border: 1px solid var(--wcag-ui-tabs-outline-color, #c5c5cb);
    border-radius: var(--wcag-ui-tabs-panel-radius, .5rem);
  }

  /* The first tab is selected, so its edge continues into the panel's: no rounded corner there */
  .wcag-ui-tabs__panel--flush-start {
    border-top-left-radius: 0;
  }

  .wcag-ui-tabs__panel--underline {
    --wcag-ui-tabs-panel-padding-inline: 0;
  }

  /* ── States ── */
  .wcag-ui-tabs__panel[hidden] {
    display: none;
  }
</style>
