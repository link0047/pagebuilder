<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { setBuildView } from "./build-list-context";
  import type { ViewMode } from "./build.types";

  type Props = HTMLAttributes<HTMLElement> & {
    /** The accessible name for the list, e.g. "Builds". */
    label: string;
    viewMode?: ViewMode;
    children: Snippet;
  };

  let { label, viewMode = "list", children, class: className, ...restProps }: Props = $props();

  setBuildView({
    get view() {
      return viewMode;
    },
  });
</script>

{#if viewMode === "list"}
  <!--
    If the columns still don't fit, this region scrolls sideways. A scroll container has to be
    focusable, or keyboard users can't scroll it, so the tabindex is intentional.
  -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="app-build-list__scroll" role="region" aria-label="{label} table" tabindex="0">
    <!-- restProps first so it can't replace the table role or its class. -->
    <div {...restProps} role="table" aria-label={label} class={["app-build-list__table", className]}>
      <div role="rowgroup" class="app-build-list__head">
        <div role="row" class="app-build-list__head-row">
          <span role="columnheader">Name</span>
          <span role="columnheader" data-col="brand"><span data-label>Brand</span></span>
          <span role="columnheader">Status</span>
          <span role="columnheader" data-col="edited">Last edited by</span>
          <span role="columnheader" data-col="updated">Updated</span>
          <span role="columnheader">Last copied to CMS</span>
          <span role="columnheader">Goes live</span>
          <span role="columnheader"><span class="app-visually-hidden">Actions</span></span>
        </div>
      </div>
      <div role="rowgroup" class="app-build-list__body">
        {@render children()}
      </div>
    </div>
  </div>
{:else}
  <ul {...restProps} aria-label={label} class={["app-build-list__grid", className]}>
    {@render children()}
  </ul>
{/if}

<style>
  /*
   * Columns drop out by the list's own width, not the window's, because the sidebar takes a
   * variable amount of space. Rows and header cells mark the optional columns with data-col.
   *
   *   wide        all eight columns
   *   < 72rem     "Last edited by" goes
   *   < 60rem     "Brand" shows only its dot (the text stays for screen readers)
   *   < 52rem     "Updated" goes
   *
   * Name, Status, Last copied, Goes live and the actions always stay: they say what needs attention.
   * The thresholds are estimates. Tune them against the real column widths once this renders.
   */

  /* ── Variables ── */
  /* The table and the grid are alternate views of the same list, so each carries its own. */
  .app-build-list__table {
    --app-build-list-row-padding-inline: .75rem;
    --app-build-list-column-gap: 1rem;
    --app-build-list-border-color: var(--app-build-border, #e3e5e8);
    --app-build-list-head-padding-block: .75rem;
    --app-build-list-head-font-size: .75rem;
    --app-build-list-head-font-weight: 600;
    --app-build-list-head-letter-spacing: .06em;
    --app-build-list-head-color: var(--app-build-text-muted, #6a707c);
  }

  .app-build-list__grid {
    --app-build-list-grid-min-column-width: 16rem;
    --app-build-list-grid-gap: 1.5rem 1rem;
  }

  /* ── Base ── */
  .app-build-list__scroll {
    container: app-build-list / inline-size;
    min-width: 0;
    overflow-x: auto;
  }

  .app-build-list__table {
    display: grid;
    grid-template-columns:
      minmax(14rem, 2.5fr) /* name */
      auto /* brand */
      auto /* status */
      auto /* last edited by */
      auto /* updated */
      minmax(9rem, 1fr) /* last copied */
      minmax(7rem, 1fr) /* goes live */
      auto; /* actions */
    column-gap: var(--app-build-list-column-gap);
  }

  .app-build-list__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--app-build-list-grid-min-column-width), 1fr));
    gap: var(--app-build-list-grid-gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* ── Elements ── */
  .app-build-list__head,
  .app-build-list__body,
  .app-build-list__head-row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
  }

  .app-build-list__head-row {
    align-items: center;
    padding-block: var(--app-build-list-head-padding-block);
    padding-inline: var(--app-build-list-row-padding-inline);
    border-block-end: 1px solid var(--app-build-list-border-color);
    font-size: var(--app-build-list-head-font-size);
    font-weight: var(--app-build-list-head-font-weight);
    letter-spacing: var(--app-build-list-head-letter-spacing);
    text-transform: uppercase;
    color: var(--app-build-list-head-color);
  }

  .app-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* ── Layouts ── */
  @container app-build-list (max-width: 72rem) {
    .app-build-list__table {
      grid-template-columns:
        minmax(14rem, 2.5fr) /* name */
        auto /* brand */
        auto /* status */
        auto /* updated */
        minmax(9rem, 1fr) /* last copied */
        minmax(7rem, 1fr) /* goes live */
        auto; /* actions */
    }

    .app-build-list__table :global([data-col="edited"]) {
      display: none;
    }
  }

  @container app-build-list (max-width: 60rem) {
    /* Visually hidden, still read aloud. The dot's color alone isn't the whole story. */
    .app-build-list__table :global([data-col="brand"] [data-label]) {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  @container app-build-list (max-width: 52rem) {
    .app-build-list__table {
      grid-template-columns:
        minmax(14rem, 2.5fr) /* name */
        auto /* brand */
        auto /* status */
        minmax(9rem, 1fr) /* last copied */
        minmax(7rem, 1fr) /* goes live */
        auto; /* actions */
    }

    .app-build-list__table :global([data-col="updated"]) {
      display: none;
    }
  }
</style>
