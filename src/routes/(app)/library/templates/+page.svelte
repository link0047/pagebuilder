<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { getTemplates } from "#lib/api/templates.remote.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import LibraryDetail from "#lib/components/app/library/LibraryDetail.svelte";
  import LibraryDetailHeader from "#lib/components/app/library/LibraryDetailHeader.svelte";
  import LibraryEmpty from "#lib/components/app/library/LibraryEmpty.svelte";
  import LibraryFilter from "#lib/components/app/library/LibraryFilter.svelte";
  import LibraryItem from "#lib/components/app/library/LibraryItem.svelte";
  import LibraryPanel from "#lib/components/app/library/LibraryPanel.svelte";
  import LibraryPreview from "#lib/components/app/library/LibraryPreview.svelte";
  import NewBuildDialog from "#lib/components/app/NewBuildDialog.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Chip from "#lib/components/wcag-ui/Chip.svelte";
  import Searchbox from "#lib/components/wcag-ui/Searchbox.svelte";
  import { BLANK_TEMPLATE, BRAND_IDS } from "#lib/types/builds.types.ts";
  import type { BrandId, TemplateResult } from "#lib/types/builds.types.ts";
  import { plural, shortDate } from "#lib/utils/format.ts";
  import { BRANDS } from "#lib/components/app/build-helpers.ts";
  import { getLibraryContext } from "#lib/components/app/library/library-context.ts";

  const appState = getAppState();
  const { notify } = getLibraryContext();

  // ── What the list shows ──
  // The built-in Blank page is always first and is not a row in the database. The rest are the team's templates.
  type Row = {
    id: string;
    name: string;
    description: string | null;
    pageType: string;
    brand: BrandId | null;
    content: unknown;
    thumbnailUrl: string | null;
    author: string | null;
    updatedAt: string | null;
    createdBy: string | null;
    builtIn: boolean;
  };

  const BLANK_ROW: Row = {
    id: BLANK_TEMPLATE.id,
    name: BLANK_TEMPLATE.name,
    description: BLANK_TEMPLATE.description,
    pageType: "Any page",
    brand: null,
    content: BLANK_TEMPLATE.content,
    thumbnailUrl: null,
    author: null,
    updatedAt: null,
    createdBy: null,
    builtIn: true,
  };

  function pageTypeLabel(value: string): string {
    return value
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  function toRow(template: TemplateResult): Row {
    return {
      id: template.id,
      name: template.name,
      description: template.description,
      pageType: pageTypeLabel(template.build_type),
      brand: template.brand,
      content: template.content,
      thumbnailUrl: template.thumbnail_url,
      author: template.author,
      updatedAt: template.updated_at,
      createdBy: template.created_by,
      builtIn: false,
    };
  }

  // ── Filters ──
  type BrandFilter = BrandId | "all";

  let brand = $state<BrandFilter>(appState.preferences?.defaultBrandFilter ?? "all");
  let query = $state("");
  let draft = $state("");

  // ── The list ──
  // Templates load for the chosen brand. The search then runs here, so "0 of 8 templates" knows the 8.
  let templates = $state.raw<TemplateResult[]>([]);
  let listState = $state<"loading" | "ready" | "error">("loading");
  let loadToken = 0;

  async function loadList() {
    const token = ++loadToken;
    listState = "loading";
    try {
      const rows = await getTemplates({ brand: brand === "all" ? undefined : brand });
      if (token !== loadToken) return;
      templates = rows;
      listState = "ready";
    } catch (error) {
      if (token !== loadToken) return;
      console.error("Failed to load templates:", error);
      listState = "error";
    }
  }

  $effect(() => {
    brand;
    untrack(() => loadList());
  });

  const needle = $derived(query.trim().toLowerCase());
  const matches = (row: Row) => needle === "" || row.name.toLowerCase().includes(needle);

  // Blank belongs to every brand, so only the search can hide it.
  const allRows = $derived<Row[]>([BLANK_ROW, ...templates.map(toRow)]);
  const rows = $derived(allRows.filter(matches));

  const countText = $derived(
    needle ? `${rows.length} of ${plural(allRows.length, "template")}` : plural(rows.length, "template"),
  );
  const noTeamTemplates = $derived(listState === "ready" && templates.length === 0 && brand === "all" && needle === "");

  function clearSearch() {
    query = "";
    draft = "";
  }

  // ── The chosen template ──
  // The address names it (?id=), so a refresh or a shared link opens the same one.
  let selectedId = $state<string | null>(page.url.searchParams.get("id"));

  function choose(id: string | null) {
    if (id === selectedId) return;
    selectedId = id;
    const url = new URL(page.url.href);
    if (id) url.searchParams.set("id", id);
    else url.searchParams.delete("id");
    goto(url, { replace: true, reset: false });
  }

  // Keep the chosen one while it is still listed. Otherwise the first one is chosen, which is Blank until a search hides it.
  $effect(() => {
    if (listState !== "ready") return;
    const list = rows;
    untrack(() => {
      if (!list.some((row) => row.id === selectedId)) choose(list[0]?.id ?? null);
    });
  });

  const selected = $derived(rows.find((row) => row.id === selectedId) ?? null);

  // ── Use it ──
  let isNewBuildOpen = $state(false);
  const canEdit = $derived(appState.can("edit"));

  // ── Change it ──
  // Opens the template itself in the editor. A Lead changes only the templates they made, an Admin any, and the
  // built-in Blank page is not a row, so it can't be changed.
  const canChange = $derived(
    Boolean(selected) &&
      !selected!.builtIn &&
      appState.can("manageTemplates") &&
      (selected!.createdBy === appState.user?.id || appState.role === "admin"),
  );

  function editTemplate() {
    const row = selected;
    const template = row ? templates.find((candidate) => candidate.id === row.id) : undefined;
    if (!row || !template || !canChange) return;

    // Opening it would replace the build in the editor, and let go of nothing the build holds
    if (appState.currentBuildId || appState.isDirty) {
      notify("Exit the build you have open first, then edit the template.");
      return;
    }

    const opened = appState.openLibraryItem(
      { kind: "template", id: template.id, revision: template.revision },
      template.content,
      { name: template.name, brand: template.brand, buildType: template.build_type },
    );
    if (!opened) {
      notify("This template can't be opened for editing.");
      return;
    }

    // Exit editing goes back to the Library, where this person was working.
    appState.setReturnTo(location.pathname + location.search);
    goto("/editor");
  }
</script>

<svelte:head>
  <title>Page templates - Library - Page Builder</title>
</svelte:head>

<LibraryPanel tab="templates">
  {#snippet controls()}
    <Searchbox
      label="Search templates"
      hideLabel
      placeholder="Search templates"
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
    </div>
  {/snippet}

  {#snippet status()}
    <p class="app-library-count" aria-live="polite">{listState === "ready" ? countText : " "}</p>
  {/snippet}

  {#if listState === "loading"}
    <ul class="app-library-skeleton" aria-busy="true" aria-label="Loading templates">
      {#each [0, 1, 2] as row (row)}
        <li class="app-library-skeleton__row">
          <span class="app-skeleton app-library-skeleton__thumb"></span>
          <span class="app-library-skeleton__lines"><span class="app-skeleton"></span><span class="app-skeleton"></span></span>
        </li>
      {/each}
    </ul>
  {:else if listState === "error"}
    <LibraryEmpty title="Couldn't load templates" description="Check your connection and try again.">
      <Button onclick={loadList}>Try again</Button>
    </LibraryEmpty>
  {:else if rows.length === 0}
    <LibraryEmpty
      icon="library"
      title={`No templates match “${query}”`}
      description={`Check the spelling, or clear the search to see all ${allRows.length} templates.`}
    >
      <Button color="primary" onclick={clearSearch}>Clear search</Button>
    </LibraryEmpty>
  {:else}
    <ul class="app-library-list" aria-label="Page templates">
      {#each rows as row (row.id)}
        <LibraryItem
          name={row.name}
          meta={row.builtIn
            ? ["No sections"]
            : [
                `${row.pageType}${row.brand ? ` · ${BRANDS[row.brand].label}` : ""}`,
                `${row.author ?? "Unknown"}${row.updatedAt ? ` · ${shortDate(row.updatedAt)}` : ""}`,
              ]}
          thumbnailUrl={row.thumbnailUrl}
          empty={row.builtIn}
          selected={row.id === selectedId}
          onselect={() => choose(row.id)}
        >
          {#snippet badge()}
            {#if row.builtIn}<Chip size="xs" color="secondary">Built in</Chip>{/if}
          {/snippet}
        </LibraryItem>
      {/each}
    </ul>

    {#if noTeamTemplates}
      <p class="app-library-templates-note">
        No team templates yet. An admin can turn any build into a template from its Build menu, with Save as template.
      </p>
    {/if}
  {/if}
</LibraryPanel>

<LibraryDetail label="Template">
  {#if selected}
    <div class="app-library-template">
      <LibraryDetailHeader
        title={selected.name}
        byline={selected.updatedAt
          ? `Updated ${shortDate(selected.updatedAt)}${selected.author ? ` by ${selected.author}` : ""}`
          : undefined}
      >
        {#snippet chips()}
          {#if selected.builtIn}
            <Chip size="sm" color="secondary">Built in</Chip>
          {:else}
            <Chip size="sm" color="secondary">{selected.pageType}</Chip>
            {#if selected.brand}
              <Chip size="sm" variant="outlined">
                {#snippet start()}
                  <span class="app-library-dot" style:background-color={BRANDS[selected.brand!].color} aria-hidden="true"></span>
                {/snippet}
                {BRANDS[selected.brand].label}
              </Chip>
            {/if}
          {/if}
        {/snippet}

        {#snippet actions()}
          <Button color="primary" size="lg" disabled={!canEdit} onclick={() => (isNewBuildOpen = true)}>
            Use this template
          </Button>
          {#if !selected.builtIn}
            <Button
              variant="outlined"
              color="neutral"
              size="lg"
              disabled={!canChange}
              title={canChange ? undefined : "Only the person who made a template, or an admin, can edit it"}
              onclick={editTemplate}
            >
              Edit
            </Button>
          {/if}
        {/snippet}
      </LibraryDetailHeader>

      {#if selected.builtIn}
        <p class="app-library-template__text">An empty page. Always available, and it cannot be edited or deleted.</p>
      {:else if selected.description}
        <p class="app-library-template__text">{selected.description}</p>
      {/if}

      <LibraryPreview content={selected.content} />
    </div>
  {/if}
</LibraryDetail>

<NewBuildDialog
  bind:open={isNewBuildOpen}
  initialTemplateId={selected && !selected.builtIn ? selected.id : null}
  initialBrand={selected?.brand ?? undefined}
/>

<style>
  .app-library-template {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .app-library-template__text {
    margin: 0;
    color: #5d5d5d;
    font-size: .875rem;
    line-height: 1.5;
  }

  .app-library-templates-note {
    margin: .5rem;
    padding: .75rem 1rem;
    border-radius: .75rem;
    background-color: #f4f5f7;
    color: #5d5d5d;
    font-size: .8125rem;
    line-height: 1.5;
  }

  .app-library-dot {
    display: inline-block;
    inline-size: .5rem;
    block-size: .5rem;
    border-radius: 50%;
  }
</style>
