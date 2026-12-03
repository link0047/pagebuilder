<script lang="ts">
  import { tick, untrack } from "svelte";
  import { createDisclosure } from "#lib/components/wcag-ui/attachments/index.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Image from "#lib/components/wcag-ui/Image.svelte";
  import AppMenu from "./AppMenu.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import Searchbox from "#lib/components/wcag-ui/Searchbox.svelte";
  import SegmentedButton from "#lib/components/wcag-ui/SegmentedButton.svelte";
  import SegmentedControl from "#lib/components/wcag-ui/SegmentedControl.svelte";
  import Tooltip from "#lib/components/wcag-ui/Tooltip.svelte";
  import BuildEmptyState from "./BuildEmptyState.svelte";
  import BuildFilters from "./BuildFilters.svelte";
  import BuildItem from "./BuildItem.svelte";
  import BuildList from "./BuildList.svelte";
  import BuildEmptyGrid from "./BuildEmptyGrid.svelte";
  import BuildSkeleton from "./BuildSkeleton.svelte";
  import {
    DEFAULT_FILTERS,
    SCOPES,
    SORT_OPTIONS,
    clearFilters,
    countPageTypes,
    countStatuses,
    filterBuilds,
    hasActiveFilters,
    pluralBuilds,
    scopeBuilds,
    sortBuilds,
    type Filters,
    type Scope,
    type SortKey,
  } from "./build-filters";
  import type { Build, BuildAction, ViewMode } from "./build.types";

  let gridButtonRef = $state<HTMLLabelElement>();
  let listButtonRef = $state<HTMLLabelElement>();

  type Props = {
    builds: Build[];
    currentUser: string;
    /** The build the person was last editing. Shows the "Continue editing" banner. */
    resume?: Build | null;
    /**
     * True while the builds are loading. The header, tabs and filters show right away and the list
     * shows placeholders, so nothing here has to wait for the data.
     */
    loading?: boolean;
    /** The load failed. Shows a message with a retry in place of the list. */
    failed?: boolean;
    onretry?: () => void;
    /** Bind these to the URL (see `filtersToParams`) so a refresh or a shared link keeps the view. */
    filters?: Filters;
    sort?: SortKey;
    viewMode?: ViewMode;
    onaction?: (action: BuildAction, build: Build) => void;
    onnewbuild?: () => void;
    /** False for someone who can't create builds (a Viewer): the New build button is left out. */
    canCreate?: boolean;
    /** Which tabs to show. Defaults to all of them. */
    scopes?: Scope[];
    /** Start from a template. Without it, the empty states don't offer that choice. */
    onfromtemplate?: () => void;
    /** The first-run tour. Without it, the empty state has no tour link. */
    ontour?: () => void;
  };

  let {
    builds,
    currentUser,
    resume = null,
    loading = false,
    failed = false,
    onretry,
    filters = $bindable({ ...DEFAULT_FILTERS }),
    sort = $bindable("updated"),
    viewMode = $bindable("list"),
    onaction,
    onnewbuild,
    canCreate = true,
    scopes,
    onfromtemplate,
    ontour,
  }: Props = $props();

  const uid = $props.id();
  const sortMenu = createDisclosure();

  // What is typed in the search box. It reaches `filters.query` once the typing pauses.
  let draft = $state(untrack(() => filters.query));
  let searchRef = $state<HTMLInputElement | null>(null);

  // The query can change from outside (the URL, or "Clear filters" below). Depends on the query only, so
  // typing a trailing space isn't trimmed away while the person is still typing.
  $effect(() => {
    const query = filters.query;
    untrack(() => {
      if (draft.trim() !== query) draft = query;
    });
  });

  const scoped = $derived(scopeBuilds(builds, filters.scope, currentUser, filters.archiveView));
  // Every build the team can see, whatever the tab. The "My builds is empty" state says how many there are.
  const teamTotal = $derived(scopeBuilds(builds, "all", currentUser).length);
  const shown = $derived(sortBuilds(filterBuilds(scoped, filters), sort));

  // Rows and cards mount a page at a time, so a long list doesn't put hundreds of thumbnails on the page
  // at once. Everything is still loaded, which keeps the counts, filters and search working on the whole list.
  const RENDER_PAGE_SIZE = 50;
  let visibleCount = $state(RENDER_PAGE_SIZE);
  const visible = $derived(shown.slice(0, visibleCount));
  const remaining = $derived(Math.max(0, shown.length - visibleCount));

  // A different tab, filter, search or sort is a different list, so it starts again from the first page.
  // The view mode and a reload after an action keep what has been revealed.
  const listKey = $derived(JSON.stringify(filters) + "|" + sort);
  $effect(() => {
    void listKey;
    untrack(() => (visibleCount = RENDER_PAGE_SIZE));
  });
  const statusCounts = $derived(countStatuses(scoped));
  const pageTypeCounts = $derived(countPageTypes(scoped));

  const filtered = $derived(hasActiveFilters(filters) || filters.query.trim() !== "");
  const countText = $derived(filtered ? `${shown.length} of ${pluralBuilds(scoped.length)}` : pluralBuilds(scoped.length));
  // The search box owns the live region. Typing, ticking a filter and clearing all change this text.
  const liveStatus = $derived(
    loading ? "Loading builds" : shown.length === 0 ? (scoped.length === 0 ? "No builds" : "No builds match") : countText,
  );

  const sortLabel = $derived(SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "");

  const savedAt = $derived(
    resume
      ? new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(resume.updatedAt))
      : "",
  );

  const query = $derived(filters.query.trim());
  const filtersOn = $derived(hasActiveFilters(filters));

  // Which empty state to show. Search beats filters, because the search text is what the person just typed.
  const emptyKind = $derived.by(() => {
    if (shown.length > 0) return null;
    if (scoped.length > 0) return query ? "search" : "filters";
    if (filters.scope === "all") return "first-run";
    if (filters.scope === "mine") return teamTotal > 0 ? "mine" : "first-run";
    if (filters.scope === "templates") return "templates";
    return filters.archiveView === "deleted" ? "deleted" : "archived";
  });

  // With nothing at all, filtering and sorting have nothing to work on, so they stay out of the way.
  const firstRun = $derived(!loading && !failed && emptyKind === "first-run");

  let results = $state<HTMLElement | null>(null);

  async function focusSearch() {
    // The button that was pressed is about to go, so focus moves to the search box.
    await tick();
    searchRef?.focus();
  }

  function clearSearch() {
    filters = { ...filters, query: "" };
    draft = "";
    focusSearch();
  }

  function resetFilters() {
    filters = clearFilters(filters);
    focusSearch();
  }

  async function showMore() {
    visibleCount += RENDER_PAGE_SIZE;
    // The button goes away after the last page, so focus moves to the results instead of being lost.
    if (visibleCount >= shown.length) {
      await tick();
      results?.focus({ preventScroll: true });
    }
  }

  /** For buttons that switch tab. The button goes away, so focus lands on the new results. */
  async function showScope(next: Scope, patch: Partial<Filters> = {}) {
    filters = { ...filters, ...patch, scope: next };
    await tick();
    results?.focus();
  }
</script>

<div class="app-build-manager">
  <header class="app-build-manager__header">
    <h1 id="{uid}-heading" class="app-build-manager__heading">Builds</h1>

    <Searchbox
      label="Search builds"
      hideLabel
      placeholder="Search by name, author or date"
      shape="rounded"
      buttonPosition="leading"
      buttonLabel="Search"
      status={liveStatus}
      bind:ref={searchRef}
      bind:value={draft}
      onsearch={(event) => (filters = { ...filters, query: event.query })}
    />

    <div class="app-build-manager__header-end">
      <SegmentedControl
        label="View"
        hideLabel
        size="lg"
        class="app-build-manager__view-toggle"
        bind:value={() => viewMode, (next) => (viewMode = next as ViewMode)}
      >
        <SegmentedButton bind:ref={gridButtonRef} value="grid">
          <svg class="app-build-manager__icon app-build-manager__icon--outline" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
            <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
          </svg>
          <span class="app-visually-hidden">Grid view</span>
        </SegmentedButton>
        <SegmentedButton bind:ref={listButtonRef} value="list">
          <svg class="app-build-manager__icon app-build-manager__icon--outline" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <span class="app-visually-hidden">List view</span>
        </SegmentedButton>
      </SegmentedControl>
      <Tooltip anchor={gridButtonRef} placement="bottom">Grid view</Tooltip>
      <Tooltip anchor={listButtonRef} placement="bottom">List view</Tooltip>

      {#if canCreate}
        <Button color="primary" size="lg" onclick={() => onnewbuild?.()}>
          <svg class="app-build-manager__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
          </svg>
          New build
        </Button>
      {/if}
    </div>
  </header>

  {#if resume && !loading}
    <section class="app-build-manager__resume" aria-labelledby="{uid}-resume">
      <div class="app-build-manager__resume-thumb">
        <Image class="app-build-manager__resume-img" src={resume.thumbnail ?? undefined} alt="" width={64} height={44} />
      </div>
      <div class="app-build-manager__resume-text">
        <h2 id="{uid}-resume" class="app-build-manager__resume-heading">Continue editing</h2>
        <p class="app-build-manager__resume-line">
          <strong>{resume.name}</strong>
          <span class="app-build-manager__resume-saved">· All changes saved at {savedAt}</span>
        </p>
      </div>
      <Button color="primary" onclick={() => onaction?.("edit", resume)}>
        Continue<span class="app-visually-hidden"> editing {resume.name}</span>
      </Button>
    </section>
  {/if}

  <div class="app-build-manager__controls">
    <SegmentedControl
      label="Show"
      hideLabel
      bind:value={() => filters.scope, (next) => (filters = { ...filters, scope: next as Scope })}
    >
      {#each SCOPES.filter((scope) => !scopes || scopes.includes(scope.value)) as scope (scope.value)}
        <SegmentedButton value={scope.value}>{scope.label}</SegmentedButton>
      {/each}
    </SegmentedControl>

    {#if !firstRun}
      <BuildFilters bind:filters {statusCounts} {pageTypeCounts} total={scoped.length} />
    {/if}

    <div class="app-build-manager__controls-end">
      {#if loading}
        <span class="app-build-manager__count-placeholder" aria-hidden="true"></span>
      {:else}
        <p class="app-build-manager__count">{countText}</p>
      {/if}

      {#if !firstRun}
        <Button variant="ghost" size="sm" {@attach sortMenu.trigger}>
          Sort: {sortLabel}
          <svg class="app-build-manager__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 10l5 5 5-5z" />
          </svg>
        </Button>
        <AppMenu disclosure={sortMenu} label="Sort builds" placement="bottom-end">
          {#each SORT_OPTIONS as option (option.value)}
            <MenuItem kind="menuitemradio" checked={sort === option.value} onclick={() => (sort = option.value)}>
              {option.label}
            </MenuItem>
          {/each}
        </AppMenu>
      {/if}
    </div>
  </div>

  <!-- Focus lands here when a button in an empty state switches tab, because that button is gone by then. -->
  <section
    bind:this={results}
    class="app-build-manager__results"
    aria-label="Builds"
    aria-busy={loading || undefined}
    tabindex="-1"
  >
    {#if loading}
      <p class="app-visually-hidden" role="status">Loading builds</p>
      <BuildList label="Builds" {viewMode} aria-hidden="true">
        <BuildSkeleton view={viewMode} />
      </BuildList>
    {:else if failed}
      <BuildEmptyState icon="build" title="Couldn't load builds">
        Check your connection and try again.
        {#snippet actions()}
          <Button color="primary" onclick={() => onretry?.()}>Try again</Button>
        {/snippet}
      </BuildEmptyState>
    {:else if shown.length > 0}
      <BuildList label="Builds" {viewMode}>
        {#each visible as build (build.id)}
          <BuildItem {build} {currentUser} {onaction} />
        {/each}
      </BuildList>
      {#if remaining > 0}
        <div class="app-build-manager__more">
          <p class="app-build-manager__more-text" role="status">Showing {visible.length} of {shown.length}</p>
          <Button variant="outlined" onclick={showMore}>
            Show {Math.min(RENDER_PAGE_SIZE, remaining)} more
          </Button>
        </div>
      {/if}
    {:else if emptyKind === "first-run"}
      {#if viewMode === "grid"}
        <BuildEmptyGrid {onnewbuild} {onfromtemplate} />
      {:else}
        <BuildEmptyState icon="build" title="No builds yet">
          Builds are your homepages. Start from a blank page or a template, then copy the code into the CMS when it is ready.
          {#snippet actions()}
            <Button color="primary" size="lg" onclick={() => onnewbuild?.()}>
              <svg class="app-build-manager__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
              </svg>
              New build
            </Button>
            {#if onfromtemplate}
              <Button variant="outlined" size="lg" onclick={() => onfromtemplate?.()}>Start from a template</Button>
            {/if}
            {#if ontour}
              <Button variant="ghost" color="primary" onclick={() => ontour?.()}>Take the 2-minute tour</Button>
            {/if}
          {/snippet}
        </BuildEmptyState>
      {/if}
    {:else if emptyKind === "mine"}
      <BuildEmptyState icon="build" title="You have not made any builds yet">
        Builds you create or are the last to edit show up here. The team has {teamTotal} builds you can look at or copy.
        {#snippet actions()}
          <Button color="primary" size="lg" onclick={() => onnewbuild?.()}>New build</Button>
          <Button variant="outlined" size="lg" onclick={() => showScope("all")}>See all {teamTotal} builds</Button>
        {/snippet}
      </BuildEmptyState>
    {:else if emptyKind === "templates"}
      <BuildEmptyState icon="build" title="No templates yet">
        Admins can save a build as a template from its menu. Templates show up here for everyone to start from.
      </BuildEmptyState>
    {:else if emptyKind === "filters"}
      <BuildEmptyState icon="filter" title="No builds match these filters">
        Try a wider date range, or remove a status or page type. {pluralBuilds(scoped.length)} {scoped.length === 1 ? "is" : "are"} hidden by the filters.
        {#snippet actions()}
          <Button color="primary" onclick={resetFilters}>Clear filters</Button>
        {/snippet}
      </BuildEmptyState>
    {:else if emptyKind === "search"}
      <BuildEmptyState icon="search" title="No builds match “{query}”">
        Search looks at the build name, who edited it and the date. Check the spelling, or try fewer words.
        {#snippet actions()}
          <Button color="primary" onclick={clearSearch}>Clear search</Button>
          {#if filters.scope !== "archived"}
            <Button variant="outlined" onclick={() => showScope("archived", { archiveView: "archived" })}>
              Search archived builds
            </Button>
          {/if}
        {/snippet}
      </BuildEmptyState>
    {:else if emptyKind === "archived"}
      <BuildEmptyState icon="archive" title="Nothing archived">
        Archive a build from its three-dot menu to tidy the list. Archived builds stay here and can be restored.
      </BuildEmptyState>
    {:else if emptyKind === "deleted"}
      <BuildEmptyState icon="trash" title="Nothing deleted recently">
        Deleted builds stay here for 30 days, then they are gone for good. You can restore them until then.
      </BuildEmptyState>
    {/if}
  </section>
</div>

<style>
  /* ── Variables ── */
  .app-build-manager {
    /* Public theme tokens, read by the list, rows, cards, tags and filters below. */
    --app-build-border: #dfe3ee;
    --app-build-text-muted: #5a6272;
    --app-build-surface-hover: #f4f6fb;

    --app-build-manager-gap: 1.25rem;
    --app-build-manager-font-family: var(--wcag-ui-font-family, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);

    /* Header */
    --app-build-manager-header-gap: .75rem 1.5rem;
    --app-build-manager-header-end-gap: .75rem;
    --app-build-manager-heading-font-size: 1.75rem;
    --app-build-manager-search-basis: 18rem;
    --app-build-manager-search-max-width: 34rem;
    --app-build-manager-icon-size: 1.25rem;

    /* Continue editing banner */
    --app-build-manager-resume-gap: .75rem 1rem;
    --app-build-manager-resume-padding: .75rem 1rem;
    --app-build-manager-resume-border-radius: .75rem;
    --app-build-manager-resume-bg-color: #f4f6fc;
    --app-build-manager-resume-heading-color: #2a508f;
    --app-build-manager-resume-thumb-width: 4rem;
    --app-build-manager-resume-thumb-height: 2.75rem;
    --app-build-manager-resume-thumb-border-radius: .375rem;
    --app-build-manager-resume-text-basis: 16rem;

    /* Filters and sort row */
    --app-build-manager-controls-gap: .75rem 1rem;
    --app-build-manager-controls-padding-block-end: 1rem;
    --app-build-manager-controls-end-gap: .5rem;
    --app-build-manager-count-font-size: .875rem;
  }

  /* ── Base ── */
  .app-build-manager {
    display: grid;
    gap: var(--app-build-manager-gap);
    min-width: 0;
    font-family: var(--app-build-manager-font-family);
  }

  /* ── Elements ── */
  .app-build-manager__header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--app-build-manager-header-gap);
  }

  .app-build-manager__heading {
    margin: 0;
    font-size: var(--app-build-manager-heading-font-size);
    line-height: 1.2;
  }

  .app-build-manager__header :global(.wcag-ui-searchbox) {
    flex: 1 1 var(--app-build-manager-search-basis);
    max-width: var(--app-build-manager-search-max-width);
  }

  .app-build-manager__header-end {
    display: flex;
    align-items: center;
    gap: var(--app-build-manager-header-end-gap);
    margin-inline-start: auto;
  }

  .app-build-manager__icon {
    width: var(--app-build-manager-icon-size);
    height: var(--app-build-manager-icon-size);
    fill: currentColor;
  }

  /* The view toggle is as tall as the New build button beside it (both are the large size, 3rem: the segment is
     the control's height minus the track padding either side). Each segment is as wide as it is tall, so the
     segments are squares. :global because the class lands on the control's own element. */
  :global(.app-build-manager__view-toggle .wcag-ui-segmented-button__face) {
    min-width: calc(var(--wcag-ui-segmented-height) - 2 * var(--wcag-ui-segmented-track-padding));
    padding-inline: 0;
  }

  /* The icon sits in a text span, where an inline svg rides on the text baseline and ends up off-center.
     A flex box centers it in both directions. */
  :global(.app-build-manager__view-toggle .wcag-ui-segmented-button__text) {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* The grid and list icons are outlines: stroked, not filled. */
  .app-build-manager__icon--outline {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .app-build-manager__resume {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--app-build-manager-resume-gap);
    padding: var(--app-build-manager-resume-padding);
    border: 1px solid var(--app-build-border);
    border-radius: var(--app-build-manager-resume-border-radius);
    background: var(--app-build-manager-resume-bg-color);
  }

  .app-build-manager__resume-thumb {
    flex: none;
    width: var(--app-build-manager-resume-thumb-width);
    height: var(--app-build-manager-resume-thumb-height);
    overflow: hidden;
    border: 1px solid var(--app-build-border);
    border-radius: var(--app-build-manager-resume-thumb-border-radius);
  }

  /* Image sets its own object-fit and height, so this needs the extra specificity. */
  .app-build-manager__resume-thumb :global(img.app-build-manager__resume-img) {
    height: 100%;
    object-fit: cover;
  }

  .app-build-manager__resume-text {
    flex: 1 1 var(--app-build-manager-resume-text-basis);
    min-width: 0;
  }

  .app-build-manager__resume-heading {
    margin: 0;
    font-size: .75rem;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--app-build-manager-resume-heading-color);
  }

  .app-build-manager__resume-line {
    margin: .125rem 0 0;
    overflow-wrap: anywhere;
  }

  .app-build-manager__resume-saved {
    color: var(--app-build-text-muted);
  }

  .app-build-manager__controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--app-build-manager-controls-gap);
    padding-block-end: var(--app-build-manager-controls-padding-block-end);
    border-block-end: 1px solid var(--app-build-border);
  }

  .app-build-manager__controls-end {
    display: flex;
    align-items: center;
    gap: var(--app-build-manager-controls-end-gap);
    margin-inline-start: auto;
  }

  .app-build-manager__count {
    margin: 0;
    font-size: var(--app-build-manager-count-font-size);
    color: var(--app-build-text-muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* Stands in for the count while loading, the same height as its text. */
  .app-build-manager__count-placeholder {
    width: 5rem;
    height: 1rem;
    border-radius: .375rem;
    background: #e8ebf2;
  }

  .app-build-manager__more {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .75rem;
    padding-block-start: 1.5rem;
  }

  .app-build-manager__more-text {
    margin: 0;
    font-size: var(--app-build-manager-count-font-size);
    color: var(--app-build-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .app-build-manager__results:focus {
    outline: none;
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
</style>
