<script lang="ts">
  import Badge from "#lib/components/wcag-ui/Badge.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Image from "#lib/components/wcag-ui/Image.svelte";
  import BuildActions from "./BuildActions.svelte";
  import BuildTag from "./BuildTag.svelte";
  import { getAppState } from "./app-state.svelte.ts";
  import { openActionFor } from "./build-open.ts";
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
    onaction?: (action: BuildAction, build: Build) => void;
  };

  let { build, currentUser, onaction }: Props = $props();

  const appState = getAppState();

  const brand = $derived(BRANDS[build.brand]);
  const lockedByOther = $derived(isLockedByOther(build, currentUser));
  const sync = $derived(getSyncState(build));
  const goLive = $derived(getGoLiveState(build));
  // What a click on the card does. Null for a deleted build, which can only be restored.
  const openAs = $derived(openActionFor(build, { lockedByOther, canEdit: appState.can("edit") }));

  // "Copied 3 hours ago · up to date" and "Goes live Oct 7 (overdue)".
  const syncText = $derived(
    sync.copied
      ? `Copied ${sync.label.toLowerCase() === "yesterday" ? "yesterday" : sync.label}${sync.tag ? ` · ${sync.tag.label.toLowerCase()}` : ""}`
      : sync.label,
  );
  const goLiveText = $derived(
    goLive.muted || !goLive.date
      ? ""
      : build.status === "Live"
        ? goLive.label
        : `Goes live ${goLive.date}${goLive.tag?.tone === "danger" ? " (overdue)" : ""}`,
  );
  const summary = $derived([syncText, goLiveText].filter(Boolean).join(" · "));
</script>

<li class={["app-build-card", openAs && "app-build-card--openable"]}>
  <div class="app-build-card__media">
    <Image class="app-build-card__media-img" src={build.thumbnail ?? undefined} alt="" width={280} height={160} />

    <div class="app-build-card__status">
      <Chip size="xs" color={STATUS_COLORS[build.status]}>{build.status}</Chip>
    </div>

    <!-- Above the click area of the whole card, so these buttons keep their own clicks. -->
    <div class="app-build-card__actions-layer">
      <BuildActions {build} {lockedByOther} appearance="overlay" {onaction} />
    </div>

    {#if lockedByOther && build.lockedBy}
      <div class="app-build-card__lock">
        <BuildTag tone="warning" icon="lock">{build.lockedBy} is editing</BuildTag>
      </div>
    {/if}
  </div>

  <div class="app-build-card__body">
    <h3 class="app-build-card__title">
      {#if openAs}
        <!-- The name is the button. Its click area is stretched over the whole card (see the ::after below). -->
        <button type="button" class="app-build-card__open" onclick={() => onaction?.(openAs, build)}>{build.name}</button>
      {:else}
        {build.name}
      {/if}
    </h3>
    <p class="app-build-card__meta">
      <Badge dot size="xs" style="--wcag-ui-badge-bg-color: {brand.color}; --wcag-ui-badge-border-width: 0;" />
      <span class="app-visually-hidden">{brand.label}.</span>
      <span>{build.lastEditedBy} · {formatRelative(build.updatedAt)}</span>
    </p>
    <p class="app-build-card__summary">{summary}</p>
  </div>
</li>

<style>
  /* ── Variables ── */
  .app-build-card {
    --app-build-card-gap: .75rem;
    --app-build-card-accent-color: var(--app-build-accent, #2a3f8f);

    /* Thumbnail */
    --app-build-card-media-border-width: 1px;
    --app-build-card-media-border-color: var(--app-build-border, #e3e5e8);
    --app-build-card-media-border-radius: .5rem;
    --app-build-card-media-aspect-ratio: 7 / 4;
    --app-build-card-status-offset: .5rem;
    --app-build-card-lock-padding-block: .375rem;
    --app-build-card-lock-padding-inline: .5rem;
    --app-build-card-lock-bg-color: color-mix(in srgb, var(--app-build-tag-surface, #fff) 88%, transparent);

    /* Text under the thumbnail */
    --app-build-card-body-gap: .25rem;
    --app-build-card-title-font-size: .9375rem;
    --app-build-card-title-font-weight: 600;
    --app-build-card-meta-gap: .375rem;
    --app-build-card-meta-font-size: .8125rem;
    --app-build-card-meta-color: var(--app-build-text-muted, #6a707c);
  }

  /* ── Base ── */
  .app-build-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--app-build-card-gap);
    min-width: 0;
    list-style: none;
  }

  /* ── Elements ── */
  .app-build-card__media {
    position: relative;
    overflow: hidden;
    border: var(--app-build-card-media-border-width) solid var(--app-build-card-media-border-color);
    border-radius: var(--app-build-card-media-border-radius);
  }

  .app-build-card__media :global(img.app-build-card__media-img) {
    height: auto;
    aspect-ratio: var(--app-build-card-media-aspect-ratio);
    object-fit: cover;
  }

  .app-build-card__status {
    position: absolute;
    inset-block-start: var(--app-build-card-status-offset);
    inset-inline-start: var(--app-build-card-status-offset);
  }

  /* The layer is the thumbnail's size and lets clicks through, except on the buttons inside it. */
  .app-build-card__actions-layer {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
  }

  .app-build-card__actions-layer :global(.app-build-actions) {
    pointer-events: auto;
  }

  /* Looks like the title, not a button. */
  .app-build-card__open {
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  /* Covers the whole card, so a click anywhere on it opens the build. The buttons above sit over it. */
  .app-build-card__open::after {
    content: "";
    position: absolute;
    inset: 0;
  }

  .app-build-card__open:focus-visible {
    outline: none;
  }

  .app-build-card__lock {
    position: absolute;
    inset-inline: 0;
    inset-block-end: 0;
    display: flex;
    padding-block: var(--app-build-card-lock-padding-block);
    padding-inline: var(--app-build-card-lock-padding-inline);
    background: var(--app-build-card-lock-bg-color);
  }

  .app-build-card__body {
    display: flex;
    flex-direction: column;
    gap: var(--app-build-card-body-gap);
    min-width: 0;
  }

  .app-build-card__title {
    margin: 0;
    font-size: var(--app-build-card-title-font-size);
    font-weight: var(--app-build-card-title-font-weight);
    overflow-wrap: anywhere;
  }

  .app-build-card__meta,
  .app-build-card__summary {
    display: flex;
    align-items: center;
    gap: var(--app-build-card-meta-gap);
    margin: 0;
    font-size: var(--app-build-card-meta-font-size);
    color: var(--app-build-card-meta-color);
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

  /* ── States ── */
  .app-build-card--openable {
    cursor: pointer;
  }

  /* The ring goes on the thumbnail, like hover, because the button itself is hidden behind the card. */
  .app-build-card:has(.app-build-card__open:focus-visible) .app-build-card__media {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
  }

  .app-build-card:is(:hover, :focus-within) .app-build-card__media {
    border-color: var(--app-build-card-accent-color);
    box-shadow: 0 0 0 var(--app-build-card-media-border-width) var(--app-build-card-accent-color);
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    /* Border and shadow colors are flattened, so mark the hovered or focused card with an outline */
    .app-build-card:is(:hover, :focus-within) .app-build-card__media {
      outline: 2px solid Highlight;
    }
  }
</style>
