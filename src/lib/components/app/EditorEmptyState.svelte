<script lang="ts">
  import "#lib/components/app/skeleton.css";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import { getRecentBuilds } from "#lib/api/builds.remote.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import type { BuildListItem } from "#lib/types/builds.types.ts";

  export type Props = {
    /** Opens the new build dialog. */
    onnewbuild: () => void;
    /** Opens a build in the editor, or view-only when someone else is editing it. */
    onopen: (build: BuildListItem, options?: { viewOnly?: boolean }) => void | Promise<unknown>;
  };

  let { onnewbuild, onopen }: Props = $props();

  const appState = getAppState();

  const RECENT_COUNT = 3;

  // A Viewer can open builds to look at them, but not edit or create any.
  const canEdit = $derived(!appState.userResolved || appState.can("edit"));

  let loadState = $state<"loading" | "ready" | "error">("loading");
  let recent = $state<BuildListItem[]>([]);
  let openingId = $state<string | null>(null);

  const BRAND_LABELS: Record<string, string> = { spencers: "Spencer's", spirit: "Spirit" };

  onMount(async () => {
    try {
      // Ask for a few extra rows: archived and deleted builds are filtered out below.
      const rows = await getRecentBuilds({ limit: RECENT_COUNT * 3 });
      recent = rows.filter((row) => !row.archived_at && !row.deleted_at && !row.is_template).slice(0, RECENT_COUNT);
      loadState = "ready";
    } catch (error) {
      console.error("Failed to load recent builds:", error);
      loadState = "error";
    }
  });

  // A failed load falls back to the plain "no build open" screen, so only an empty,
  // successful result means the person has never made a build.
  const isFirstRun = $derived(canEdit && loadState === "ready" && recent.length === 0);

  const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto", style: "short" });

  function timeAgo(iso: string): string {
    const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
    const steps: [Intl.RelativeTimeFormatUnit, number][] = [
      ["day", 86400],
      ["hour", 3600],
      ["minute", 60],
    ];
    for (const [unit, size] of steps) {
      if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
    }
    return "just now";
  }

  function meta(build: BuildListItem): string {
    const who = build.updated_by_name ?? build.author;
    return [who, timeAgo(build.updated_at)].filter(Boolean).join(" · ");
  }

  async function open(build: BuildListItem, options?: { viewOnly?: boolean }) {
    if (openingId) return;
    openingId = build.id;
    try {
      await onopen(build, options);
    } finally {
      openingId = null;
    }
  }
</script>

<section class="app-editor-empty" aria-labelledby="app-editor-empty-title" aria-busy={loadState === "loading"}>
  <div class="app-editor-empty__inner">
      <div class="app-editor-empty__icon" aria-hidden="true">
        <Icon size="1.75rem"><use href="#editor" /></Icon>
      </div>

      <!-- Only the recent builds wait for the network. While loading, this shows the "No build open"
           screen, which is right for everyone except someone who has never made a build. -->
      {#if isFirstRun}
        <h1 id="app-editor-empty-title" class="app-editor-empty__title">Nothing to edit yet</h1>
        <p class="app-editor-empty__text">
          Create your first build to start. Pick a template or start from a blank page.
        </p>
        <div class="app-editor-empty__actions">
          <Button color="primary" onclick={onnewbuild}>New build</Button>
          <Button variant="outlined" color="neutral" onclick={onnewbuild}>Browse templates</Button>
        </div>
        <p class="app-editor-empty__note">Builds you create or open show up here so you can jump back in.</p>
      {:else}
        <h1 id="app-editor-empty-title" class="app-editor-empty__title">No build open</h1>
        <p class="app-editor-empty__text">
          {canEdit
            ? "The editor shows one build at a time. Open one from your list, or start a new build."
            : "The editor shows one build at a time. Open one from the list of builds to look at it."}
        </p>
        <div class="app-editor-empty__actions">
          <Button color="primary" onclick={() => goto("/builds")}>Open a build</Button>
          <Button variant="outlined" color="neutral" onclick={onnewbuild}>New build</Button>
        </div>

        {#if loadState === "loading" || recent.length > 0}
          <section class="app-editor-empty__recent" aria-labelledby="app-editor-empty-recent">
            <header class="app-editor-empty__recent-header">
              <h2 id="app-editor-empty-recent" class="app-editor-empty__recent-title">Pick up where you left off</h2>
              <a class="app-editor-empty__link" href="/builds">See all builds</a>
            </header>

            {#if loadState === "loading"}
              <ul class="app-editor-empty__list" aria-hidden="true">
                {#each [0, 1, 2] as placeholder (placeholder)}
                  <li class="app-editor-empty__row">
                    <span class="app-skeleton app-editor-empty__thumb"></span>
                    <div class="app-editor-empty__row-text">
                      <span class="app-skeleton app-editor-empty__skeleton--name"></span>
                      <span class="app-skeleton app-editor-empty__skeleton--meta"></span>
                    </div>
                    <span class="app-skeleton app-editor-empty__skeleton--pill"></span>
                    <span class="app-skeleton app-editor-empty__skeleton--button"></span>
                  </li>
                {/each}
              </ul>
              <p class="app-editor-empty__sr" role="status">Loading recent builds</p>
            {:else}
            <ul class="app-editor-empty__list">
              {#each recent as build (build.id)}
                {@const lockedByOther = build.lock_active && !!build.locked_by && build.locked_by !== appState.user?.id}
                {@const viewOnly = lockedByOther || !canEdit}
                <li class="app-editor-empty__row">
                  {#if build.thumbnail_url}
                    <img class="app-editor-empty__thumb" src={build.thumbnail_url} alt="" width="40" height="40" />
                  {:else}
                    <span class="app-editor-empty__thumb" aria-hidden="true"></span>
                  {/if}

                  <div class="app-editor-empty__row-text">
                    <span class="app-editor-empty__row-name">{build.name}</span>
                    <span class="app-editor-empty__row-meta">
                      <span
                        class="app-editor-empty__brand-dot app-editor-empty__brand-dot--{build.brand}"
                        aria-hidden="true"
                      ></span>
                      {BRAND_LABELS[build.brand] ?? build.brand} · {meta(build)}
                    </span>
                  </div>

                  <span class="app-editor-empty__status">{build.status}</span>
                  {#if viewOnly}
                    {#if lockedByOther}
                      <span class="app-editor-empty__lock">{build.locked_by_name} is editing</span>
                    {/if}
                    <Button
                      variant="outlined"
                      color="neutral"
                      size="sm"
                      loading={openingId === build.id}
                      onclick={() => open(build, { viewOnly: true })}
                    >
                      {lockedByOther ? "View only" : "View"}<span class="app-editor-empty__sr"> {build.name}</span>
                    </Button>
                  {:else}
                    <Button
                      variant="outlined"
                      color="primary"
                      size="sm"
                      loading={openingId === build.id}
                      onclick={() => open(build)}
                    >
                      Edit<span class="app-editor-empty__sr"> {build.name}</span>
                    </Button>
                  {/if}
                </li>
              {/each}
            </ul>
            {/if}
          </section>
        {/if}
      {/if}
  </div>
</section>

<style>
  /* ── Variables ── */
  .app-editor-empty {
    --app-editor-empty-bg-color: #f6f7fb;
    --app-editor-empty-icon-bg-color: #e4eaf7;
    --app-editor-empty-icon-color: #2a508f;
    --app-editor-empty-text-color: #4a4f5c;
    --app-editor-empty-card-bg-color: #fff;
    --app-editor-empty-border-color: #e3e5ea;
    --app-editor-empty-gap: 1rem;
  }

  /* ── Base ── */
  .app-editor-empty {
    /* Spans the sidebar and preview columns of the app grid. */
    grid-area: sidebar / sidebar / preview / preview;
    display: flex;
    justify-content: center;
    align-items: center;
    min-width: 0;
    overflow-y: auto;
    padding: 2rem 1rem;
    background-color: var(--app-editor-empty-bg-color);
    border-top: 1px solid var(--app-editor-empty-border-color);
  }

  /* ── Elements ── */
  .app-editor-empty__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .75rem;
    width: min(100%, 32rem);
    margin-block: auto;
    text-align: center;
  }

  .app-editor-empty__icon {
    display: grid;
    place-items: center;
    width: 4rem;
    height: 4rem;
    margin-block-end: .5rem;
    border-radius: 1rem;
    background-color: var(--app-editor-empty-icon-bg-color);
    color: var(--app-editor-empty-icon-color);
  }

  .app-editor-empty__title {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 700;
  }

  .app-editor-empty__text {
    margin: 0;
    max-width: 26rem;
    font-size: .875rem;
    line-height: 1.4;
    color: var(--app-editor-empty-text-color);
  }

  .app-editor-empty__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: .5rem;
    margin-block-start: .5rem;
  }

  .app-editor-empty__note {
    margin: .5rem 0 0;
    font-size: .8125rem;
    color: var(--app-editor-empty-text-color);
  }

  .app-editor-empty__recent {
    width: 100%;
    margin-block-start: 1.5rem;
    padding: .75rem;
    border: 1px solid var(--app-editor-empty-border-color);
    border-radius: .75rem;
    background-color: var(--app-editor-empty-card-bg-color);
    text-align: start;
  }

  .app-editor-empty__recent-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 1rem;
    padding-block-end: .5rem;
  }

  .app-editor-empty__recent-title {
    margin: 0;
    font-size: .875rem;
    font-weight: 700;
  }

  .app-editor-empty__link {
    font-size: .75rem;
    font-weight: 600;
    color: var(--app-editor-empty-icon-color);
  }

  .app-editor-empty__list {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .app-editor-empty__row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: .5rem .75rem;
    padding-block: .5rem;
    border-block-start: 1px solid var(--app-editor-empty-border-color);
  }

  /* The real thumbnail sets its own background; a placeholder keeps the shared one. */
  .app-editor-empty__thumb.app-skeleton {
    background-color: var(--app-skeleton-bg-color);
  }

  .app-editor-empty__thumb {
    flex: none;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: .375rem;
    background-color: var(--app-editor-empty-icon-bg-color);
    object-fit: cover;
    object-position: top;
  }

  .app-editor-empty__row-text {
    display: flex;
    flex-direction: column;
    flex: 1 1 10rem;
    min-width: 0;
    gap: .125rem;
  }

  .app-editor-empty__row-name {
    overflow: hidden;
    font-size: .8125rem;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-editor-empty__row-meta {
    display: flex;
    align-items: center;
    gap: .375rem;
    font-size: .75rem;
    color: var(--app-editor-empty-text-color);
  }

  .app-editor-empty__brand-dot {
    flex: none;
    width: .4375rem;
    height: .4375rem;
    border-radius: 50%;
    background-color: #6b7280;
  }

  .app-editor-empty__brand-dot--spencers { background-color: #1b6b57; }
  .app-editor-empty__brand-dot--spirit { background-color: #c2410c; }

  .app-editor-empty__status,
  .app-editor-empty__lock {
    padding: .125rem .5rem;
    border-radius: 999px;
    background-color: #eceef3;
    font-size: .6875rem;
    font-weight: 600;
    color: #3a3f4b;
  }

  .app-editor-empty__lock {
    background-color: #fff3d6;
    color: #7a4b00;
  }

  /* Placeholders match the real row's sizes so nothing jumps when the builds arrive. */
  .app-editor-empty__skeleton--name { width: 55%; height: .8125rem; }
  .app-editor-empty__skeleton--meta { width: 75%; height: .75rem; }
  .app-editor-empty__skeleton--pill { width: 3.25rem; height: 1.25rem; border-radius: 999px; }
  .app-editor-empty__skeleton--button { width: 3.75rem; height: 2rem; border-radius: .5rem; }

  .app-editor-empty__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
