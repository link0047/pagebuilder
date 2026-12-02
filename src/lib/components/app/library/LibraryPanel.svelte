<script lang="ts">
  import type { Snippet } from "svelte";
  import { goto } from "$app/navigation";
  import SegmentedButton from "#lib/components/wcag-ui/SegmentedButton.svelte";
  import SegmentedControl from "#lib/components/wcag-ui/SegmentedControl.svelte";

  export type LibraryTab = "templates" | "sections";

  type Props = {
    tab: LibraryTab;
    /** The search box and the filters. Left out while there is nothing to search. */
    controls?: Snippet;
    /** The line under the filters, for the count and the sort. */
    status?: Snippet;
    /** The list itself, or what stands in for it. */
    children?: Snippet;
  };

  let { tab, controls, status, children }: Props = $props();

  const uid = $props.id();
</script>

<section class="app-library-panel" aria-labelledby="{uid}-heading">
  <header class="app-library-panel__header">
    <h1 id="{uid}-heading" class="app-library-panel__heading">Library</h1>

    <SegmentedControl
      label="Library"
      hideLabel
      class="app-library-panel__tabs"
      bind:value={() => tab, (next) => goto(`/library/${next}`)}
    >
      <SegmentedButton value="templates">Page templates</SegmentedButton>
      <SegmentedButton value="sections">Saved sections</SegmentedButton>
    </SegmentedControl>

    {#if controls}
      <div class="app-library-panel__controls">
        {@render controls()}
      </div>
    {/if}
  </header>

  {#if status}
    <div class="app-library-panel__status">
      {@render status()}
    </div>
  {/if}

  <div class="app-library-panel__body">
    {@render children?.()}
  </div>
</section>

<style>
  :root {
    --app-library-panel-border-color: #d9dce3;
    --app-library-panel-heading-size: var(--app-heading-page-size, 1.5rem);
    --app-library-muted-color: #5d5d5d;
    --app-library-skeleton-color: #eceef2;
  }

  .app-library-panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    border-inline-end: 1px solid var(--app-library-panel-border-color);
    background-color: #fff;
  }

  .app-library-panel__header {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.5rem 1rem 1rem;
  }

  .app-library-panel__heading {
    margin: 0;
    font-size: var(--app-library-panel-heading-size);
    font-weight: var(--app-heading-weight, 700);
    line-height: 1.2;
  }

  /* The two tabs share the width of the panel. */
  .app-library-panel :global(.app-library-panel__tabs .wcag-ui-segmented__track) {
    justify-self: stretch;
  }

  .app-library-panel__controls {
    display: flex;
    flex-direction: column;
    gap: .75rem;
  }

  .app-library-panel__status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: .5rem;
    padding: 0 1rem .5rem;
    border-block-end: 1px solid var(--app-library-panel-border-color);
  }

  .app-library-panel__body {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
  }

  /* What the two tabs put in the panel: filters, the count line, the list and its placeholders. */
  .app-library-panel :global(.app-library-filters) {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
  }

  .app-library-panel :global(.app-library-count) {
    margin: 0;
    color: var(--app-library-muted-color);
    font-size: .8125rem;
  }

  .app-library-panel :global(.app-library-sort__chevron) {
    inline-size: 1rem;
    block-size: 1rem;
    fill: currentColor;
  }

  .app-library-panel :global(.app-library-list),
  .app-library-panel :global(.app-library-skeleton) {
    display: flex;
    flex-direction: column;
    gap: .25rem;
    margin: 0;
    padding: .5rem;
    list-style: none;
  }

  .app-library-panel :global(.app-library-hint) {
    margin: 0;
    padding: 1.5rem 1rem;
    color: var(--app-library-muted-color);
    font-size: .875rem;
    line-height: 1.5;
  }

  .app-library-panel :global(.app-library-skeleton__row) {
    display: flex;
    align-items: center;
    gap: .75rem;
    padding: .75rem;
  }

  .app-library-panel :global(.app-library-skeleton__thumb),
  .app-library-panel :global(.app-library-skeleton__lines span) {
    display: block;
    border-radius: .5rem;
    background-color: var(--app-library-skeleton-color);
  }

  .app-library-panel :global(.app-library-skeleton__thumb) {
    flex: none;
    inline-size: 4.5rem;
    block-size: 3.25rem;
  }

  .app-library-panel :global(.app-library-skeleton__lines) {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: .5rem;
  }

  .app-library-panel :global(.app-library-skeleton__lines span) {
    block-size: .75rem;
  }

  .app-library-panel :global(.app-library-skeleton__lines span:first-child) {
    inline-size: 70%;
  }

  .app-library-panel :global(.app-library-skeleton__lines span:last-child) {
    inline-size: 45%;
  }
</style>
