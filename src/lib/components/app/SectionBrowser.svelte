<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { getSavedSections } from "#lib/api/saved-sections.remote.ts";
  import { getAppState } from "./app-state.svelte.ts";
  import type { SavedSectionListItem } from "#lib/types/builds.types.ts";
  import { sectionTypeLabel } from "#lib/utils/section-type.ts";
  import { DefaultThumb } from "./section-thumbnails/index.ts";
  import { NEW_DAYS, type SectionInfo } from "./section-types.ts";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";

  /**
   * The part of Add section that picks what to add: Sections and Library tabs.
   * The Add section panel and the popover from the preview's plus buttons both show it.
   */
  export type Props = {
    sections: SectionInfo[];
    onpick: (name: string) => void;
    /** A saved section from the Library tab was picked. */
    onpicksaved?: (id: string) => void | Promise<void>;
    /** Escape was pressed. */
    onclose?: () => void;
    /** The tab to open on. Read once, when the browser appears. */
    initialTab?: "sections" | "library";
    /** Focus the search box when it appears. */
    autofocus?: boolean;
  };

  let { sections, onpick, onpicksaved, onclose, initialTab = "sections", autofocus = true }: Props = $props();

  type Tab = "sections" | "library";
  const TABS: { id: Tab; label: string }[] = [
    { id: "sections", label: "Sections" },
    { id: "library", label: "Library" },
  ];

  const uid = $props.id();
  const appState = getAppState();

  // A section that names the kinds of build it is for (a category nav) is only offered in those. The build's type
  // is a plain string at runtime, so it is compared as one.
  const available = $derived(
    sections.filter((section) => !section.pageTypes || section.pageTypes.includes(appState.buildType as string))
  );

  // The Library tab lists the saved sections of the build's brand that this person can see: their own and the
  // ones shared with the brand. It loads each time the tab opens, so a section saved a moment ago is there.
  let saved = $state.raw<SavedSectionListItem[]>([]);
  let savedState = $state<"loading" | "ready" | "error">("loading");
  let adding = $state<string | null>(null);
  let savedToken = 0;

  async function loadSaved() {
    const token = ++savedToken;
    savedState = "loading";
    try {
      const query = getSavedSections({ brand: appState.brand, sort: "updated" });
      await query.refresh();
      const rows = await query;
      if (token !== savedToken) return;
      saved = rows;
      savedState = "ready";
    } catch (error) {
      if (token !== savedToken) return;
      console.error("Failed to load saved sections:", error);
      savedState = "error";
    }
  }

  async function pickSaved(id: string) {
    if (adding || !onpicksaved) return;
    adding = id;
    try {
      await onpicksaved(id);
    } finally {
      adding = null;
    }
  }

  let rootRef = $state<HTMLElement>();
  let tab = $state<Tab>(untrack(() => initialTab));

  // description, addedOn and thumbnail come from each definition's section block.
  function details(section: SectionInfo) {
    return {
      description: section.description,
      addedOn: section.addedOn,
      thumbnail: section.thumbnail ?? DefaultThumb,
    };
  }

  function isNew(addedOn: string | undefined): boolean {
    if (!addedOn) return false;
    const age = (Date.now() - new Date(addedOn).getTime()) / 86_400_000;
    return age >= 0 && age < NEW_DAYS;
  }

  $effect(() => {
    if (tab === "library") void loadSaved();
  });

  onMount(() => {
    if (autofocus) rootRef?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
  });

  function handleKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !onclose) return;
    event.stopPropagation();
    onclose();
  }

  // Arrow keys move between the tabs, and focus moves with them
  function handleTabKeydown(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length];
    tab = next.id;
    rootRef?.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-tab-${next.id}`)}`)?.focus();
  }
</script>

<!-- The one place badges are drawn. -->
{#snippet badge(text: string)}
  <Chip size="xs" shape="pill" color="primary" class="app-section-browser__badge">{text}</Chip>
{/snippet}

<div bind:this={rootRef} class="app-section-browser" role="presentation" onkeydown={handleKeydown}>
  <div class="app-section-browser__controls">
    <div class="app-section-browser__tabs" role="tablist" aria-label="Add from" tabindex="-1" onkeydown={handleTabKeydown}>
      {#each TABS as item (item.id)}
        <button
          type="button"
          role="tab"
          id="{uid}-tab-{item.id}"
          class="app-section-browser__tab"
          aria-selected={tab === item.id}
          aria-controls="{uid}-panel-{item.id}"
          tabindex={tab === item.id ? 0 : -1}
          onclick={() => (tab = item.id)}
        >
          {item.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="app-section-browser__scroll">
    {#if tab === "sections"}
      <div role="tabpanel" id="{uid}-panel-sections" aria-labelledby="{uid}-tab-sections">
        <h3 class="app-section-browser__group">Page sections</h3>

          <ul class="app-section-browser__grid">
            {#each available as section (section.name)}
              {@const info = details(section)}
              {@const Thumb = info.thumbnail}
              <li>
                <button
                  type="button"
                  class="app-section-browser__card"
                  disabled={section.disabled}
                  onclick={() => onpick(section.name)}
                >
                  <span class="app-section-browser__thumb" aria-hidden="true">
                    <Thumb />
                  </span>
                  <span class="app-section-browser__name">
                    <span>{section.label}</span>
                    {#if section.disabled}
                      {@render badge("Soon")}
                    {:else if isNew(info.addedOn)}
                      {@render badge("New")}
                    {/if}
                  </span>
                  {#if info.description}
                    <span class="app-section-browser__desc">{info.description}</span>
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
      </div>
    {:else}
      <div role="tabpanel" id="{uid}-panel-library" aria-labelledby="{uid}-tab-library">
        <h3 class="app-section-browser__group">Saved sections</h3>

        {#if savedState === "loading"}
          <p class="app-section-browser__none" role="status">Loading saved sections…</p>
        {:else if savedState === "error"}
          <p class="app-section-browser__none" role="alert">
            Couldn't load saved sections.
            <button type="button" class="app-section-browser__retry" onclick={loadSaved}>Try again</button>
          </p>
        {:else if saved.length === 0}
          <p class="app-section-browser__none" role="status">
            No saved sections for this brand yet. Save a section from its menu and it will show up here.
          </p>
        {:else}
          <ul class="app-section-browser__grid">
            {#each saved as item (item.id)}
              <li>
                <button
                  type="button"
                  class="app-section-browser__card"
                  disabled={adding !== null}
                  onclick={() => pickSaved(item.id)}
                >
                  <span class="app-section-browser__thumb" aria-hidden="true">
                    {#if item.thumbnail_url}
                      <img class="app-section-browser__saved-thumb" src={item.thumbnail_url} alt="" loading="lazy" />
                    {:else}
                      {@const Fallback = DefaultThumb}
                      <Fallback />
                    {/if}
                  </span>
                  <span class="app-section-browser__name">
                    <span>{item.name}</span>
                  </span>
                  <span class="app-section-browser__desc">
                    {sectionTypeLabel(item.section_type)}{item.author ? ` · ${item.author}` : ""}
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  /* ── Variables ── */
  .app-section-browser {
    --app-section-browser-border-color: #d4d7de;
    --app-section-browser-divider-color: #e3e5ea;
    --app-section-browser-card-radius: .75rem;
    --app-section-browser-card-padding: .5rem;
    --app-section-browser-card-bg-color: #fff;
    --app-section-browser-card-hover-bg-color: #f4f6fc;
    --app-section-browser-thumb-bg-color: #eef0f3;
    --app-section-browser-thumb-radius: .5rem;
    --app-section-browser-accent-color: #2a508f;
    --app-section-browser-muted-color: #4a4f5c;
    --app-section-browser-tabs-bg-color: #eef0f3;
  }

  /* ── Base ── */
  .app-section-browser {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    min-width: 0;
    container-type: inline-size;
  }

  /* ── Elements ── */
  .app-section-browser__controls {
    display: flex;
    flex-direction: column;
    gap: .75rem;
    padding: .25rem 1rem .875rem;
    border-block-end: 1px solid var(--app-section-browser-divider-color);
  }

  .app-section-browser__tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: .25rem;
    padding: .25rem;
    border-radius: .75rem;
    background-color: var(--app-section-browser-tabs-bg-color);
  }

  .app-section-browser__tab {
    padding: .4375rem .75rem;
    border: 0;
    border-radius: .5rem;
    background: transparent;
    color: var(--app-section-browser-muted-color);
    font: inherit;
    font-size: .875rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-section-browser__tab[aria-selected="true"] {
    background-color: #fff;
    color: #212121;
    box-shadow: 0 1px 2px rgba(0, 0, 0, .14), 0 0 0 1px rgba(0, 0, 0, .04);
  }

  .app-section-browser__tab:focus-visible {
    outline: 2px solid var(--app-section-browser-accent-color);
    outline-offset: 1px;
  }

  /* The list scrolls; the search and tabs above stay put */
  .app-section-browser__scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .app-section-browser__group {
    margin: 0;
    padding: .875rem 1rem .5rem;
    font-size: .6875rem;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--app-section-browser-muted-color);
  }

  .app-section-browser__none {
    margin: 0;
    padding: 1rem;
    font-size: .875rem;
    color: var(--app-section-browser-muted-color);
  }

  .app-section-browser__saved-thumb {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    object-position: top;
    border-radius: .25rem;
  }

  .app-section-browser__retry {
    padding: 0;
    border: 0;
    background: none;
    color: var(--app-section-browser-accent-color);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }

  .app-section-browser__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: .625rem;
    margin: 0;
    padding: 0 1rem 1rem;
    list-style: none;
  }

  /* Three columns when there is room (the popover), two when there isn't (the sidebar, a narrow window) */
  @container (min-width: 30rem) {
    .app-section-browser__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .app-section-browser__card {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: .25rem;
    width: 100%;
    height: 100%;
    padding: var(--app-section-browser-card-padding);
    border: 1.5px solid var(--app-section-browser-border-color);
    border-radius: var(--app-section-browser-card-radius);
    background-color: var(--app-section-browser-card-bg-color);
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .app-section-browser__card:hover:not(:disabled) {
    background-color: var(--app-section-browser-card-hover-bg-color);
    border-color: var(--app-section-browser-accent-color);
  }

  .app-section-browser__card:focus-visible {
    outline: 2px solid var(--app-section-browser-accent-color);
    outline-offset: 2px;
  }

  .app-section-browser__card:disabled {
    opacity: .6;
    cursor: not-allowed;
  }

  .app-section-browser__thumb {
    display: block;
    margin-block-end: .375rem;
    padding: .125rem .25rem;
    border-radius: var(--app-section-browser-thumb-radius);
    background-color: var(--app-section-browser-thumb-bg-color);
  }

  .app-section-browser__thumb :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }

  .app-section-browser__name {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: .25rem;
    padding-inline: .25rem;
    font-size: .8125rem;
    font-weight: 700;
    line-height: 1.25;
  }

  .app-section-browser__desc {
    padding: 0 .25rem .25rem;
    font-size: .75rem;
    line-height: 1.35;
    color: var(--app-section-browser-muted-color);
  }

  /* A badge beside a name, not a button: smaller than the smallest chip. The doubled class beats the size class,
     which sets the same variables on the same element. */
  :global(.app-section-browser__badge.app-section-browser__badge) {
    --wcag-ui-chip-height: 1.25rem;
    --wcag-ui-chip-font-size: .6875rem;
    --wcag-ui-chip-padding-inline: .5rem;
    font-weight: 600;
    letter-spacing: .02em;
  }
</style>
