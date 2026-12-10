<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import {
    duplicateSavedSection,
    getSavedSection,
    getSavedSections,
    getSavedSectionTypes,
  } from "#lib/api/saved-sections.remote.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import type { PartialComponentNode } from "#lib/components/app/component-registry.ts";
  import AppMenu from "#lib/components/app/AppMenu.svelte";
  import DeleteSectionDialog from "#lib/components/app/library/DeleteSectionDialog.svelte";
  import LibraryDetail from "#lib/components/app/library/LibraryDetail.svelte";
  import LibraryDetailHeader from "#lib/components/app/library/LibraryDetailHeader.svelte";
  import LibraryEmpty from "#lib/components/app/library/LibraryEmpty.svelte";
  import LibraryFilter from "#lib/components/app/library/LibraryFilter.svelte";
  import LibraryItem from "#lib/components/app/library/LibraryItem.svelte";
  import LibraryPanel from "#lib/components/app/library/LibraryPanel.svelte";
  import LibraryPreview from "#lib/components/app/library/LibraryPreview.svelte";
  import RenameSectionDialog from "#lib/components/app/library/RenameSectionDialog.svelte";
  import ShareSectionDialog from "#lib/components/app/library/ShareSectionDialog.svelte";
  import { getLibraryContext } from "#lib/components/app/library/library-context.ts";
  import { createDisclosure } from "#lib/components/wcag-ui/attachments/index.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import Searchbox from "#lib/components/wcag-ui/Searchbox.svelte";
  import Tooltip from "#lib/components/wcag-ui/Tooltip.svelte";
  import type {
    BrandId,
    BuildStatus,
    SavedSectionDetail,
    SavedSectionListItem,
    SavedSectionSort,
    SavedSectionVisibility,
  } from "#lib/types/builds.types.ts";
  import { sectionTypeLabel } from "#lib/utils/section-type.ts";
  import { plural, shortDate } from "#lib/utils/format.ts";
  import { BRANDS } from "#lib/components/app/build-helpers.ts";
  import { BRAND_IDS } from "#lib/types/builds.types.ts";

  const appState = getAppState();
  const { notify } = getLibraryContext();

  // ── Filters ──
  // Everything starts clear except the brand, which starts as the person's default brand filter.
  type BrandFilter = BrandId | "all";

  const SORTS: { value: SavedSectionSort; label: string }[] = [
    { value: "updated", label: "Recently updated" },
    { value: "name", label: "Name" },
    { value: "type", label: "Section type" },
    { value: "used", label: "Most used" },
  ];

  let brand = $state<BrandFilter>(appState.preferences?.defaultBrandFilter ?? "all");
  let type = $state("");
  let shared = $state<"" | SavedSectionVisibility>("");
  let owner = $state<"" | "me">("");
  let query = $state("");
  let draft = $state("");
  let sort = $state<SavedSectionSort>("updated");

  const sortMenu = createDisclosure();
  const sortLabel = $derived(SORTS.find((option) => option.value === sort)?.label ?? "Recently updated");

  // Narrowing the list, as opposed to the brand, which only chooses whose sections these are.
  const narrowed = $derived(type !== "" || shared !== "" || owner !== "" || query !== "");

  function clearFilters() {
    type = "";
    shared = "";
    owner = "";
    query = "";
    draft = "";
    brand = "all";
  }

  // ── The list ──
  let items = $state.raw<SavedSectionListItem[]>([]);
  let typeCounts = $state.raw<{ section_type: string; count: number }[]>([]);
  let listState = $state<"loading" | "ready" | "error">("loading");
  let loadToken = 0;

  // How many saved sections the chosen brand has before any other filter. "3 of 12" needs it.
  const baseTotal = $derived(typeCounts.reduce((sum, row) => sum + row.count, 0));
  const typeOptions = $derived(
    typeCounts.map((row) => ({
      value: row.section_type,
      label: `${sectionTypeLabel(row.section_type)} (${row.count})`,
    })),
  );

  // `silent` refreshes after a change without swapping the list for placeholders. A remote query is cached by its
  // arguments, so after a change the cache has to be refreshed first or the list never changes.
  async function loadList(silent = false) {
    const token = ++loadToken;
    if (!silent) listState = "loading";

    const forBrand = brand === "all" ? undefined : brand;
    try {
      const list = getSavedSections({
        brand: forBrand,
        sectionType: type || undefined,
        ownerId: owner === "me" ? appState.user?.id : undefined,
        visibility: shared || undefined,
        q: query || undefined,
        sort,
      });
      const types = getSavedSectionTypes({ brand: forBrand });
      if (silent) await Promise.all([list.refresh(), types.refresh()]);
      const [rows, counts] = await Promise.all([list, types]);
      if (token !== loadToken) return;

      items = rows;
      typeCounts = counts;
      listState = "ready";

      // Keep the chosen one while it is still listed. Otherwise the first one is chosen.
      if (!rows.some((row) => row.id === selectedId)) choose(rows[0]?.id ?? null);
    } catch (error) {
      if (token !== loadToken) return;
      console.error("Failed to load saved sections:", error);
      if (silent) notify("Couldn't refresh the list. Reload the page.");
      else listState = "error";
    }
  }

  $effect(() => {
    // Read here so a change to any of them loads the list again.
    brand;
    type;
    shared;
    owner;
    query;
    sort;
    untrack(() => loadList());
  });

  // A type that the brand no longer has would leave the list empty with no way to see why.
  $effect(() => {
    if (listState !== "ready" || type === "") return;
    if (!typeCounts.some((row) => row.section_type === type)) type = "";
  });

  const countText = $derived(
    narrowed
      ? `${items.length} of ${plural(baseTotal, "saved section")}`
      : plural(items.length, "saved section"),
  );

  const firstRun = $derived(listState === "ready" && baseTotal === 0 && !narrowed && brand === "all");
  const noMatch = $derived(listState === "ready" && items.length === 0 && !firstRun);

  // ── The chosen section ──
  // The address names it (?id=), so a refresh or a shared link opens the same one.
  let selectedId = $state<string | null>(page.url.searchParams.get("id"));
  let detail = $state.raw<SavedSectionDetail | null>(null);
  let detailState = $state<"idle" | "loading" | "ready" | "error">("idle");
  let detailToken = 0;

  function choose(id: string | null) {
    if (id === selectedId) return;
    selectedId = id;
    const url = new URL(page.url.href);
    if (id) url.searchParams.set("id", id);
    else url.searchParams.delete("id");
    goto(url, { replace: true, reset: false });
  }

  async function loadDetail(id: string | null, silent = false) {
    const token = ++detailToken;
    if (!id) {
      detail = null;
      detailState = "idle";
      return;
    }
    if (!silent) {
      detail = null;
      detailState = "loading";
    }
    try {
      const request = getSavedSection({ id });
      if (silent) await request.refresh();
      const row = await request;
      if (token !== detailToken) return;
      detail = row;
      detailState = "ready";
      usagesShown = USAGES_FIRST;
    } catch (error) {
      if (token !== detailToken) return;
      console.error("Failed to load the saved section:", error);
      // Someone deleted it, or it was never shared with this person.
      if ((error as { status?: number })?.status === 404) {
        choose(null);
        loadList(true);
      } else if (!silent) {
        detailState = "error";
      }
    }
  }

  $effect(() => {
    const id = selectedId;
    untrack(() => loadDetail(id));
  });

  // After a change both the row and the detail need fresh data.
  async function refreshAll() {
    await Promise.all([loadList(true), loadDetail(selectedId, true)]);
  }

  // ── Who can do what ──
  const canEdit = $derived(appState.can("edit"));
  const canManage = $derived(
    Boolean(detail) && canEdit && (detail?.created_by === appState.user?.id || appState.role === "admin"),
  );

  // ── Used in ──
  const USAGES_FIRST = 5;
  let usagesShown = $state(USAGES_FIRST);

  const STATUS_COLORS: Record<BuildStatus, "secondary" | "warning" | "info" | "primary" | "success"> = {
    Draft: "secondary",
    "In Review": "warning",
    Approved: "info",
    Ready: "primary",
    Live: "success",
  };

  // ── Actions ──
  let menuButton = $state<HTMLButtonElement | null>(null);
  let isRenameOpen = $state(false);
  let isShareOpen = $state(false);
  let isDeleteOpen = $state(false);

  function insertIntoBuild() {
    const section = detail;
    if (!section) return;

    if (!appState.currentBuildId) {
      notify("Open a build in the editor first, then come back and insert it.");
      return;
    }
    if (appState.isReadOnly) {
      notify("This build can't be changed right now. It is view-only, or someone else is editing it.");
      return;
    }

    const content = structuredClone(section.content) as { type?: string } | null;
    if (content?.type !== "component") {
      notify("This saved section can't be inserted.");
      return;
    }

    // The copy remembers where it came from, only so the library can list the builds that used it.
    // After this it is an ordinary section: editing it never changes the saved one, and the reverse.
    const at = appState.pageTree.children.length;
    const inserted = appState.insertComponent(
      { ...content, savedSection: { id: section.id } } as unknown as PartialComponentNode,
      [],
      at,
    );
    if (!inserted) {
      notify("Couldn't insert it. Try again.");
      return;
    }

    appState.selectComponent([at]);
    appState.setStatusMessage(`Inserted “${section.name}” at the end of this page`);
    // Exit editing goes back to the Library, where this person was working.
    appState.setReturnTo(location.pathname + location.search);
    goto("/editor");
  }

  // Opens the saved section itself in the editor. Saved with the revision it was opened at, so a save over
  // someone else's change is refused, and builds that already hold a copy don't change.
  function editSavedSection() {
    const section = detail;
    if (!section || !canManage) return;

    // Opening it would replace the build in the editor, and let go of nothing the build holds
    if (appState.currentBuildId || appState.isDirty) {
      notify("Exit the build you have open first, then edit the saved section.");
      return;
    }

    const opened = appState.openLibraryItem(
      { kind: "section", id: section.id, revision: section.revision },
      section.content,
      { name: section.name, brand: section.brand },
    );
    if (!opened) {
      notify("This saved section can't be opened for editing.");
      return;
    }

    // Exit editing goes back to the Library, where this person was working.
    appState.setReturnTo(location.pathname + location.search);
    goto("/editor");
  }

  async function duplicate() {
    const section = detail;
    if (!section) return;
    try {
      const copy = await duplicateSavedSection({ id: section.id });
      // It starts private and is named "… (Copy)", so it may not be in a filtered list.
      choose(copy.id);
      await loadList(true);
      notify(`Duplicated as “${copy.name}”. It is private until you share it.`);
    } catch (error) {
      console.error("Failed to duplicate the saved section:", error);
      notify("Couldn't duplicate it. Try again.");
    }
  }

  function afterDelete() {
    const name = detail?.name ?? "The saved section";
    choose(null);
    loadList(true);
    notify(`Deleted “${name}”. Builds that used it keep their copy.`);
  }
</script>

<svelte:head>
  <title>Saved sections - Library - Page Builder</title>
</svelte:head>

<LibraryPanel tab="sections">
  {#snippet controls()}
    {#if !firstRun}
      <Searchbox
        label="Search saved sections"
        hideLabel
        placeholder="Search saved sections"
        shape="rounded"
        buttonPosition="leading"
        buttonLabel="Search"
        bind:value={draft}
        onsearch={(event) => (query = event.query)}
      />

      <div class="app-library-filters">
        <LibraryFilter
          label="All brands"
          allLabel="All brands"
          value={brand === "all" ? "" : brand}
          options={BRAND_IDS.map((id) => ({ value: id, label: BRANDS[id].label, dot: BRANDS[id].color }))}
          onchange={(next) => (brand = (next || "all") as BrandFilter)}
        />
        <LibraryFilter
          label="Section type"
          allLabel="All types"
          value={type}
          options={typeOptions}
          onchange={(next) => (type = next)}
        />
        <LibraryFilter
          label="Shared with"
          allLabel="Anyone"
          value={shared}
          options={[
            { value: "private", label: "Only me" },
            { value: "brand", label: "Everyone on the brand" },
          ]}
          onchange={(next) => (shared = next as typeof shared)}
        />
        <LibraryFilter
          label="Owner"
          allLabel="Anyone"
          value={owner}
          options={[{ value: "me", label: "Me" }]}
          onchange={(next) => (owner = next as typeof owner)}
        />
      </div>
    {/if}
  {/snippet}

  {#snippet status()}
    {#if listState === "ready"}
      <p class="app-library-count" aria-live="polite">{countText}</p>
      {#if items.length > 1}
        <Button variant="ghost" size="sm" {@attach sortMenu.trigger}>
          Sort: {sortLabel}
          <svg class="app-library-sort__chevron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 10l5 5 5-5z" />
          </svg>
        </Button>
        <AppMenu disclosure={sortMenu} label="Sort saved sections" placement="bottom-end">
          {#each SORTS as option (option.value)}
            <MenuItem kind="menuitemradio" checked={sort === option.value} onclick={() => (sort = option.value)}>
              {option.label}
            </MenuItem>
          {/each}
        </AppMenu>
      {/if}
    {:else}
      <p class="app-library-count">&nbsp;</p>
    {/if}
  {/snippet}

  {#if listState === "loading"}
    <ul class="app-library-skeleton" aria-busy="true" aria-label="Loading saved sections">
      {#each [0, 1, 2, 3] as row (row)}
        <li class="app-library-skeleton__row">
          <span class="app-skeleton app-library-skeleton__thumb"></span>
          <span class="app-library-skeleton__lines"><span class="app-skeleton"></span><span class="app-skeleton"></span></span>
        </li>
      {/each}
    </ul>
  {:else if listState === "error"}
    <LibraryEmpty title="Couldn't load saved sections" description="Check your connection and try again.">
      <Button onclick={() => loadList()}>Try again</Button>
    </LibraryEmpty>
  {:else if firstRun}
    <p class="app-library-hint">Saved sections you or your team create will be listed here.</p>
  {:else if noMatch}
    <LibraryEmpty
      title="No saved sections match"
      description={query
        ? `Nothing matches “${query}”. Check the spelling, or clear the filters.`
        : "Try another section type, or show all brands."}
    >
      <Button color="primary" onclick={clearFilters}>Clear filters</Button>
    </LibraryEmpty>
  {:else}
    <ul class="app-library-list" aria-label="Saved sections">
      {#each items as item (item.id)}
        <LibraryItem
          name={item.name}
          meta={[
            `${sectionTypeLabel(item.section_type)}${item.author ? ` · ${item.author}` : ""}`,
            item.used_in_builds > 0 ? `Used in ${plural(item.used_in_builds, "build")}` : "Not used yet",
          ]}
          thumbnailUrl={item.thumbnail_url}
          selected={item.id === selectedId}
          onselect={() => choose(item.id)}
        />
      {/each}
    </ul>
  {/if}
</LibraryPanel>

<LibraryDetail label="Saved section">
  {#if firstRun}
    <LibraryEmpty
      large
      title="No saved sections yet"
      description="Save a section you like, such as a Featured Categories row, and reuse it in any build."
    >
      <ol class="app-library-steps">
        <li>
          <span class="app-library-steps__number" aria-hidden="true">1</span>
          <span><strong>Open a build</strong><br />Pick any build you can edit.</span>
        </li>
        <li>
          <span class="app-library-steps__number" aria-hidden="true">2</span>
          <span><strong>Open a section’s three-dot menu</strong><br />In Page structure, next to the section.</span>
        </li>
        <li>
          <span class="app-library-steps__number" aria-hidden="true">3</span>
          <span><strong>Choose Save to library</strong><br />Name it and pick who can use it.</span>
        </li>
      </ol>
      <Button color="primary" onclick={() => goto("/builds")}>Go to Builds</Button>
    </LibraryEmpty>
  {:else if detailState === "loading"}
    <div class="app-library-detail-skeleton" aria-busy="true" aria-label="Loading the saved section">
      <span class="app-skeleton"></span><span class="app-skeleton"></span><span class="app-skeleton"></span>
    </div>
  {:else if detailState === "error"}
    <LibraryEmpty large title="Couldn't load this saved section" description="Check your connection and try again.">
      <Button onclick={() => loadDetail(selectedId)}>Try again</Button>
    </LibraryEmpty>
  {:else if detail}
    <div class="app-library-section">
      <LibraryDetailHeader
        title={detail.name}
        byline={`Updated ${shortDate(detail.updated_at)}${detail.author ? ` by ${detail.author}` : ""}`}
      >
        {#snippet chips()}
          <Chip size="sm" color="secondary">{sectionTypeLabel(detail!.section_type)}</Chip>
          <Chip size="sm" variant="outlined">
            {#snippet start()}
              <span class="app-library-dot" style:background-color={BRANDS[detail!.brand].color} aria-hidden="true"></span>
            {/snippet}
            {BRANDS[detail!.brand].label}
          </Chip>
          <Chip size="sm" variant="outlined">
            {detail!.visibility === "brand" ? `Shared with everyone on ${BRANDS[detail!.brand].label}` : "Only me"}
          </Chip>
        {/snippet}

        {#snippet actions()}
          <Button color="primary" size="lg" disabled={!canEdit} onclick={insertIntoBuild}>Insert into build</Button>
          <Button
            variant="outlined"
            color="neutral"
            size="lg"
            disabled={!canManage}
            title={canManage ? undefined : "Only the person who made a saved section, or an admin, can edit it"}
            onclick={editSavedSection}
          >
            Edit
          </Button>
          <Button
            bind:ref={menuButton}
            variant="outlined"
            color="neutral"
            size="lg"
            shape="rounded-square"
            aria-label="More actions for {detail!.name}"
          >
            <Icon><use href="#dots-horizontal" /></Icon>
          </Button>
          {#if menuButton}
            <Tooltip anchor={menuButton} placement="bottom-end">More actions</Tooltip>
            <AppMenu anchor={menuButton} placement="bottom-end">
              <MenuItem disabled={!canManage} onclick={() => (isRenameOpen = true)}>Rename</MenuItem>
              <MenuItem disabled={!canEdit} onclick={duplicate}>Duplicate</MenuItem>
              <MenuItem disabled={!canManage} onclick={() => (isShareOpen = true)}>Sharing settings…</MenuItem>
              <div class="app-library-menu-separator" role="separator"></div>
              <MenuItem class="app-library-menu-danger" disabled={!canManage} onclick={() => (isDeleteOpen = true)}>
                Delete saved section…
              </MenuItem>
            </AppMenu>
          {/if}
        {/snippet}
      </LibraryDetailHeader>

      <LibraryPreview content={detail.content} />

      <section class="app-library-used" aria-labelledby="library-used-heading">
        <h3 id="library-used-heading" class="app-library-used__heading">
          {detail.usages.length === 0 ? "Not used yet" : `Used in ${plural(detail.usages.length, "build")}`}
        </h3>
        <p class="app-library-used__text">
          Each build has its own copy. Changing a build doesn’t change this saved section, and the other way round.
        </p>

        {#if detail.usages.length > 0}
          <ul class="app-library-used__list">
            {#each detail.usages.slice(0, usagesShown) as usage (usage.build_id)}
              <li class="app-library-used__row">
                <span class="app-library-used__name">{usage.build_name}</span>
                <Chip size="xs" color={STATUS_COLORS[usage.build_status] ?? "secondary"}>{usage.build_status}</Chip>
              </li>
            {/each}
          </ul>
          {#if detail.usages.length > usagesShown}
            <Button variant="link" onclick={() => (usagesShown = detail!.usages.length)}>
              Show {detail.usages.length - usagesShown} more
            </Button>
          {/if}
        {/if}
      </section>
    </div>
  {/if}
</LibraryDetail>

<RenameSectionDialog
  bind:open={isRenameOpen}
  section={detail}
  onrenamed={(name) => {
    refreshAll();
    notify(`Renamed to “${name}”.`);
  }}
/>

<ShareSectionDialog
  bind:open={isShareOpen}
  section={detail}
  onchanged={(visibility) => {
    refreshAll();
    notify(
      visibility === "brand"
        ? `Everyone on ${BRANDS[detail?.brand ?? "spirit"].label} can now use “${detail?.name}”.`
        : `Only you can use “${detail?.name}” now.`,
    );
  }}
/>

<DeleteSectionDialog
  bind:open={isDeleteOpen}
  section={detail}
  usedIn={detail?.usages.length ?? 0}
  ondeleted={afterDelete}
/>

<style>
  :root {
    --app-library-muted-color: #5d5d5d;
    --app-library-step-number-bg-color: #2a508f;
  }

  /* ── The empty state's steps ── */
  .app-library-steps {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    box-sizing: border-box;
    inline-size: 100%;
    margin: .5rem 0;
    padding: 1.25rem;
    border: 1px solid #d9dce3;
    border-radius: .75rem;
    list-style: none;
    text-align: start;
    font-size: .875rem;
    line-height: 1.4;
  }

  .app-library-steps li {
    display: flex;
    align-items: flex-start;
    gap: .75rem;
  }

  .app-library-steps__number {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 1.5rem;
    block-size: 1.5rem;
    border-radius: 50%;
    background-color: var(--app-library-step-number-bg-color);
    color: #fff;
    font-size: .75rem;
    font-weight: 700;
  }

  /* ── The chosen section ── */
  .app-library-section {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .app-library-detail-skeleton {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-library-detail-skeleton span {
    display: block;
    border-radius: .5rem;
  }

  .app-library-dot {
    display: inline-block;
    inline-size: .5rem;
    block-size: .5rem;
    border-radius: 50%;
  }

  .app-library-detail-skeleton span:nth-child(1) {
    inline-size: 50%;
    block-size: 2rem;
  }

  .app-library-detail-skeleton span:nth-child(2) {
    inline-size: 30%;
    block-size: 1.25rem;
  }

  .app-library-detail-skeleton span:nth-child(3) {
    block-size: 14rem;
    border-radius: 1rem;
  }

  /* ── Used in ── */
  .app-library-used {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: .5rem;
  }

  .app-library-used__heading {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
  }

  .app-library-used__text {
    margin: 0;
    color: var(--app-library-muted-color);
    font-size: .875rem;
    line-height: 1.5;
  }

  .app-library-used__list {
    box-sizing: border-box;
    inline-size: 100%;
    margin: .25rem 0 0;
    padding: 0;
    border: 1px solid #d9dce3;
    border-radius: .75rem;
    list-style: none;
  }

  .app-library-used__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: .75rem 1rem;
  }

  .app-library-used__row + .app-library-used__row {
    border-block-start: 1px solid #e6e8ed;
  }

  .app-library-used__name {
    min-width: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  /* ── The three-dot menu ── */
  .app-library-menu-separator {
    block-size: 1px;
    margin: .25rem .5rem;
    background-color: #e1e3e8;
  }

  :global(.app-library-menu-danger) {
    --wcag-ui-menuitem-color: #b22327;
  }
</style>
