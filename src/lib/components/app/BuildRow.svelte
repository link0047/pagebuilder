<script lang="ts">
  import Badge from "#lib/components/wcag-ui/Badge.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Image from "#lib/components/wcag-ui/Image.svelte";
  import BuildActions from "./BuildActions.svelte";
  import BuildTag from "./BuildTag.svelte";
  import {
    BRANDS,
    STATUS_COLORS,
    formatRelative,
    getGoLiveState,
    getSyncState,
    isLockedByOther,
  } from "./build-helpers";
  import type { Build, BuildAction } from "./build.types";

  type Props = {
    build: Build;
    currentUser: string;
    isAdmin?: boolean;
    onaction?: (action: BuildAction, build: Build) => void;
  };

  let { build, currentUser, isAdmin = false, onaction }: Props = $props();

  const brand = $derived(BRANDS[build.brand]);
  const lockedByOther = $derived(isLockedByOther(build, currentUser));
  const sync = $derived(getSyncState(build));
  const goLive = $derived(getGoLiveState(build));
</script>

<div role="row" class="app-build-row">
  <div role="rowheader" class="app-build-row__cell app-build-row__name">
    <div class="app-build-row__thumb">
      <Image class="app-build-row__thumb-img" src={build.thumbnail ?? undefined} alt="" width={56} height={40} />
    </div>
    <div class="app-build-row__name-text">
      <span class="app-build-row__title">{build.name}</span>
      {#if lockedByOther && build.lockedBy}
        <BuildTag tone="warning" icon="lock">{build.lockedBy} is editing</BuildTag>
      {/if}
    </div>
  </div>

  <!-- data-col marks the cells BuildList hides or shrinks as the list narrows. -->
  <div role="cell" class="app-build-row__cell app-build-row__brand" data-col="brand">
    <Badge dot size="xs" style="--wcag-ui-badge-bg-color: {brand.color}; --wcag-ui-badge-border-width: 0;" />
    <span data-label>{brand.label}</span>
  </div>

  <div role="cell" class="app-build-row__cell">
    <Chip size="xs" color={STATUS_COLORS[build.status]}>{build.status}</Chip>
  </div>

  <div role="cell" class="app-build-row__cell" data-col="edited">{build.lastEditedBy}</div>

  <div role="cell" class="app-build-row__cell" data-col="updated">{formatRelative(build.updatedAt)}</div>

  <div role="cell" class="app-build-row__cell app-build-row__stack">
    <span class:app-build-row__muted={!sync.copied}>{sync.label}</span>
    {#if sync.tag}
      <BuildTag tone={sync.tag.tone}>{sync.tag.label}</BuildTag>
    {/if}
  </div>

  <div role="cell" class="app-build-row__cell app-build-row__stack">
    <span class:app-build-row__muted={goLive.muted}>{goLive.label}</span>
    {#if goLive.tag}
      <BuildTag tone={goLive.tag.tone}>{goLive.tag.label}</BuildTag>
    {/if}
  </div>

  <div role="cell" class="app-build-row__cell app-build-row__actions">
    <BuildActions {build} {lockedByOther} {isAdmin} {onaction} />
  </div>
</div>

<style>
  /* ── Variables ── */
  .app-build-row {
    --app-build-row-padding-block: .75rem;
    --app-build-row-padding-inline: var(--app-build-list-row-padding-inline, .75rem);
    --app-build-row-border-color: var(--app-build-border, #e3e5e8);
    --app-build-row-hover-bg-color: var(--app-build-surface-hover, #f4f6fb);
    --app-build-row-muted-color: var(--app-build-text-muted, #6a707c);

    /* Name cell */
    --app-build-row-name-gap: .75rem;
    --app-build-row-name-text-gap: .25rem;
    --app-build-row-thumb-width: 3.5rem;
    --app-build-row-thumb-height: 2.5rem;
    --app-build-row-thumb-border-radius: .375rem;

    /* Other cells */
    --app-build-row-brand-gap: .5rem;
    --app-build-row-stack-gap: .25rem .5rem;
  }

  /* ── Base ── */
  /* The columns come from BuildList. The row inherits them through subgrid. */
  .app-build-row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: center;
    padding-block: var(--app-build-row-padding-block);
    padding-inline: var(--app-build-row-padding-inline);
    border-block-end: 1px solid var(--app-build-row-border-color);
  }

  /* ── Elements ── */
  .app-build-row__cell {
    min-width: 0;
  }

  .app-build-row__name {
    display: flex;
    align-items: center;
    gap: var(--app-build-row-name-gap);
  }

  .app-build-row__thumb {
    flex: none;
    width: var(--app-build-row-thumb-width);
    height: var(--app-build-row-thumb-height);
    overflow: hidden;
    border: 1px solid var(--app-build-row-border-color);
    border-radius: var(--app-build-row-thumb-border-radius);
  }

  /* Image sets its own object-fit and height, so this needs the extra specificity. */
  .app-build-row__thumb :global(img.app-build-row__thumb-img) {
    height: 100%;
    object-fit: cover;
  }

  .app-build-row__name-text {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--app-build-row-name-text-gap);
    min-width: 0;
  }

  .app-build-row__title {
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .app-build-row__brand {
    display: flex;
    align-items: center;
    gap: var(--app-build-row-brand-gap);
  }

  /* Two lines when the cell is narrow: the value, then its tag. */
  .app-build-row__stack {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--app-build-row-stack-gap);
  }

  .app-build-row__muted {
    color: var(--app-build-row-muted-color);
  }

  .app-build-row__actions {
    justify-self: end;
  }

  /* ── States ── */
  .app-build-row:hover,
  .app-build-row:focus-within {
    background: var(--app-build-row-hover-bg-color);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Background colors are flattened, so mark the hovered or focused row with an outline */
    .app-build-row:is(:hover, :focus-within) {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
</style>
