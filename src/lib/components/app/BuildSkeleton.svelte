<script lang="ts">
  import "./skeleton.css";
  import type { ViewMode } from "./build.types";

  type Props = {
    view: ViewMode;
    /** How many placeholder rows or cards. */
    count?: number;
  };

  let { view, count = 8 }: Props = $props();

  // Line lengths vary a little, so the placeholders don't read as a repeated stamp.
  const nameWidths = [68, 54, 76, 60, 72, 50, 64, 58];
  const widthAt = (index: number) => nameWidths[index % nameWidths.length];
</script>

<!-- Placeholders for BuildItem. The list names them for assistive technology once, with a status message. -->
{#each { length: count } as _, index (index)}
  {#if view === "list"}
    <div role="row" class="app-build-skeleton-row" aria-hidden="true">
      <div class="app-build-skeleton-row__name">
        <span class="app-skeleton app-build-skeleton app-build-skeleton__thumb"></span>
        <span class="app-build-skeleton-row__lines">
          <span class="app-skeleton app-build-skeleton app-build-skeleton__line" style:width="{widthAt(index)}%"></span>
          <span class="app-skeleton app-build-skeleton app-build-skeleton__line app-build-skeleton__line--short"></span>
        </span>
      </div>
      <span data-col="brand"><span class="app-skeleton app-build-skeleton app-build-skeleton__pill"></span></span>
      <span><span class="app-skeleton app-build-skeleton app-build-skeleton__pill"></span></span>
      <span data-col="edited"><span class="app-skeleton app-build-skeleton app-build-skeleton__line app-build-skeleton__line--cell"></span></span>
      <span data-col="updated"><span class="app-skeleton app-build-skeleton app-build-skeleton__line app-build-skeleton__line--cell"></span></span>
      <span><span class="app-skeleton app-build-skeleton app-build-skeleton__line app-build-skeleton__line--cell"></span></span>
      <span><span class="app-skeleton app-build-skeleton app-build-skeleton__line app-build-skeleton__line--cell"></span></span>
      <span><span class="app-skeleton app-build-skeleton app-build-skeleton__action"></span></span>
    </div>
  {:else}
    <li class="app-build-skeleton-card" aria-hidden="true">
      <span class="app-skeleton app-build-skeleton app-build-skeleton-card__thumb"></span>
      <span class="app-skeleton app-build-skeleton app-build-skeleton__line" style:width="{widthAt(index)}%"></span>
      <span class="app-skeleton app-build-skeleton app-build-skeleton__line app-build-skeleton__line--short"></span>
    </li>
  {/if}
{/each}

<style>
  /* ── Variables ── */
  :root {
    --app-build-skeleton-thumb-width: 4rem;
    --app-build-skeleton-thumb-height: 2.75rem;
    --app-build-skeleton-line-height: .875rem;
  }

  /* The row takes the table's columns, so the placeholders line up under the real header. */
  .app-build-skeleton-row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: center;
    padding-block: .75rem;
    padding-inline: .75rem;
    border-block-end: 1px solid var(--app-build-border, #e3e5e8);
  }

  .app-build-skeleton-row__name {
    display: flex;
    align-items: center;
    gap: .75rem;
    min-width: 0;
  }

  .app-build-skeleton-row__lines {
    display: grid;
    flex: 1;
    gap: .5rem;
    min-width: 0;
  }

  .app-build-skeleton-card {
    display: grid;
    gap: .625rem;
    align-content: start;
    list-style: none;
  }

  /* ── Elements ── */
  .app-build-skeleton__thumb {
    flex: none;
    width: var(--app-build-skeleton-thumb-width);
    height: var(--app-build-skeleton-thumb-height);
  }

  .app-build-skeleton__line {
    height: var(--app-build-skeleton-line-height);
  }

  .app-build-skeleton__line--short {
    width: 38%;
  }

  .app-build-skeleton__line--cell {
    width: 70%;
    max-width: 7rem;
  }

  .app-build-skeleton__pill {
    width: 4.5rem;
    height: 1.5rem;
    border-radius: 9999px;
  }

  .app-build-skeleton__action {
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
  }

  .app-build-skeleton-card__thumb {
    aspect-ratio: 16 / 10;
    width: 100%;
    border-radius: .75rem;
  }

</style>
