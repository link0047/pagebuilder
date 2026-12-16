<script lang="ts">
  import { untrack } from "svelte";
  import type { RootNode } from "#lib/components/page-tree.types.ts";
  import type { BrandId, BuildListItem, PageType, TemplateResult } from "#lib/types/builds.types.ts";
  import { createBuild, getBuild, getBuilds } from "#lib/api/builds.remote.ts";
  import { buildNameDatePrefix } from "#lib/utils/buildName.ts";
  import { getTemplates } from "#lib/api/templates.remote.ts";
  import { reportClient } from "#lib/utils/report-client.ts";
  import { openBuildAction } from "#lib/api/builds.actions.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { BRANDS, formatDate } from "#lib/components/app/build-helpers.ts";
  import { PAGE_TYPES } from "#lib/components/app/build-filters.ts";
  import Dialog, { type Props as DialogProps } from "#lib/components/wcag-ui/Dialog.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Searchbox from "#lib/components/wcag-ui/Searchbox.svelte";
  import Tabs from "#lib/components/wcag-ui/Tabs.svelte";
  import TabList from "#lib/components/wcag-ui/TabList.svelte";
  import Tab from "#lib/components/wcag-ui/Tab.svelte";
  import TabPanel from "#lib/components/wcag-ui/TabPanel.svelte";
  import { blankRootFor } from "./default-heading";

  type Props = {
    open: boolean;
    /** From `createDisclosure()`: the element(s) that open this dialog, and where focus returns. */
    disclosure?: DialogProps["disclosure"];
    /** Opens with this template chosen, such as from the Library. Blank when omitted. */
    initialTemplateId?: string | null;
    /** The brand to start with when `initialTemplateId` is set, because templates are listed per brand. */
    initialBrand?: BrandId;
    /** Called once the build exists, before the editor opens. Use it to refresh a list. */
    oncreated?: (id: string) => void;
  };

  let { open = $bindable(false), disclosure, initialTemplateId = null, initialBrand, oncreated }: Props = $props();

  const uid = $props.id();
  const formId = `${uid}-form`;
  const appState = getAppState();

  const RESULT_LIMIT = 60;

  const PAGE_TYPE_HINTS: Record<PageType, string> = {
    homepage: "Hero, featured categories, carousels",
    category: "Banner, subcategories, rows",
    freeform: "Any mix of sections",
  };

  type Source = "templates" | "builds";
  type Selection =
    | { kind: "blank" }
    | { kind: "template"; id: string }
    | { kind: "build"; id: string };
  type LoadState = "loading" | "ready" | "error";

  // ── Form ──
  let name = $state("");
  let goesLive = $state("");
  let brand = $state<BrandId>(appState.brand);
  let pageType = $state<PageType>("homepage");
  let selection = $state<Selection>({ kind: "blank" });
  let nameError = $state("");
  let createError = $state("");
  let isCreating = $state(false);
  let nameRef = $state<HTMLInputElement>();

  // ── Start from ──
  let source = $state<Source>("templates");
  let draft = $state("");
  let query = $state("");

  let templates = $state<TemplateResult[]>([]);
  let templatesState = $state<LoadState>("loading");
  let builds = $state<BuildListItem[]>([]);
  let buildsState = $state<LoadState>("loading");

  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const showBlank = $derived(!query || "blank".includes(query.toLowerCase()));
  const searchLabel = $derived(`Search ${source}`);
  const resultText = $derived(
    source === "templates"
      ? `${templates.length} ${templates.length === 1 ? "template" : "templates"}`
      : `${builds.length} ${builds.length === 1 ? "build" : "builds"}`,
  );

  // A selection that the brand or search just filtered out falls back to Blank.
  const activeSelection = $derived.by<Selection>(() => {
    // A copy, because TypeScript forgets what it narrowed about a changing variable inside the callbacks below.
    const current = selection;
    if (current.kind === "template" && !templates.some((t) => t.id === current.id)) return { kind: "blank" };
    if (current.kind === "build" && !builds.some((b) => b.id === current.id)) return { kind: "blank" };
    return current;
  });

  // Start fresh each time the dialog opens.
  $effect(() => {
    if (!open) return;
    untrack(() => {
      // Starts with today's date when the person asked for that in Preferences. They type the rest.
      name = appState.preferences?.datePrefixBuildNames === false ? "" : `${buildNameDatePrefix()} `;
      goesLive = "";
      brand = initialTemplateId && initialBrand ? initialBrand : appState.brand;
      pageType = "homepage";
      selection = initialTemplateId ? { kind: "template", id: initialTemplateId } : { kind: "blank" };
      nameError = "";
      createError = "";
      source = "templates";
      draft = "";
      query = "";
    });
  });

  // Each tab starts unfiltered.
  $effect(() => {
    source;
    untrack(() => {
      draft = "";
      query = "";
    });
  });

  // The search applies to the tab you are on. The other tab keeps its full count.
  $effect(() => {
    if (!open) return;
    const forBrand = brand;
    const q = source === "templates" ? query : "";
    let stale = false;
    (async () => {
      try {
        const rows = await getTemplates({ brand: forBrand, q: q || undefined });
        if (stale) return;
        templates = rows;
        templatesState = "ready";
      } catch (error) {
        console.error("Failed to load templates:", error);
        if (!stale) templatesState = "error";
      }
    })();
    return () => {
      stale = true;
    };
  });

  $effect(() => {
    if (!open) return;
    const forBrand = brand;
    const q = source === "builds" ? query : "";
    let stale = false;
    (async () => {
      try {
        const rows = await getBuilds({ brand: forBrand, q: q || undefined, limit: RESULT_LIMIT });
        if (stale) return;
        builds = rows;
        buildsState = "ready";
      } catch (error) {
        console.error("Failed to load builds:", error);
        if (!stale) buildsState = "error";
      }
    })();
    return () => {
      stale = true;
    };
  });

  function isSelected(kind: Selection["kind"], id?: string) {
    const current = activeSelection;
    if (current.kind !== kind) return false;
    return current.kind === "blank" || current.id === id;
  }

  async function contentFor(current: Selection): Promise<unknown> {
    if (current.kind === "template") {
      return templates.find((t) => t.id === current.id)?.content ?? blankRootFor(brand);
    }
    if (current.kind === "build") {
      // The list rows carry no content, so fetch the one that was picked.
      return (await getBuild({ id: current.id })).content;
    }
    return blankRootFor(brand);
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (isCreating) return;

    const trimmed = name.trim();
    // The date alone isn't a name.
    if (!trimmed || trimmed === buildNameDatePrefix()) {
      nameError = "Enter a name for the build.";
      nameRef?.focus();
      return;
    }

    isCreating = true;
    createError = "";
    try {
      const content = await contentFor(activeSelection);
      const created = await createBuild({
        name: trimmed,
        buildType: pageType,
        brand,
        content: content as RootNode,
        // The date input gives yyyy-mm-dd. A go-live date is a day, so it is stored as local midnight.
        goesLiveAt: goesLive ? new Date(`${goesLive}T00:00:00`).toISOString() : undefined,
      });
      oncreated?.(created.id);

      // On failure openBuildAction shows its own message, and the build is in the list either way.
      await openBuildAction(appState, { id: created.id });
      open = false;
    } catch (error) {
      console.error("Failed to create build:", error);
      reportClient(error, "save.create-build", { brand, pageType, startedFrom: activeSelection.kind });
      createError = "Couldn't create the build. Try again.";
    } finally {
      isCreating = false;
    }
  }
</script>

{#snippet thumb(src: string | null)}
  <span class="app-new-build-dialog__thumb">
    {#if src}
      <img class="app-new-build-dialog__thumb-img" {src} alt="" loading="lazy" />
    {:else}
      <span class="app-new-build-dialog__thumb-band"></span>
      <span class="app-new-build-dialog__thumb-dots" aria-hidden="true">
        <span></span><span></span><span></span><span></span>
      </span>
    {/if}
  </span>
{/snippet}

{#snippet startCard(kind: Selection["kind"], id: string | undefined, title: string, meta: string, src: string | null)}
  <li>
    <label class="app-new-build-dialog__card">
      <input
        class="app-new-build-dialog__radio"
        type="radio"
        name="{uid}-start"
        checked={isSelected(kind, id)}
        onchange={() => (selection = kind === "blank" ? { kind: "blank" } : ({ kind, id } as Selection))}
      />
      {#if kind === "blank"}
        <span class="app-new-build-dialog__thumb app-new-build-dialog__thumb--blank">
          <span class="app-new-build-dialog__blank-plus" aria-hidden="true">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 5v14M5 12h14" /></svg>
          </span>
        </span>
      {:else}
        {@render thumb(src)}
      {/if}
      <span class="app-new-build-dialog__card-body">
        <span class="app-new-build-dialog__card-title">
          <span class="app-new-build-dialog__card-name">{title}</span>
          {#if kind === "blank"}
            <span class="app-new-build-dialog__tag">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6z" /></svg>
              Built in
            </span>
          {/if}
        </span>
        <span class="app-new-build-dialog__card-meta">{meta}</span>
      </span>
    </label>
  </li>
{/snippet}

<Dialog
  title="Create new build"
  {disclosure}
  size="lg"
  bind:open
  initialFocus={nameRef}
  closeOnEsc={!isCreating}
  closeOnOutsideClick={!isCreating}
  hasCloseButton={!isCreating}
>
  <form id={formId} class="app-new-build-dialog" inert={isCreating} onsubmit={handleSubmit} novalidate>
    <!-- Name and go-live -->
    <div class="app-new-build-dialog__row">
      <div class="app-new-build-dialog__field app-new-build-dialog__field--name">
        <label class="app-new-build-dialog__label" for="{uid}-name">Build name</label>
        <input
          id="{uid}-name"
          class="app-new-build-dialog__input"
          type="text"
          placeholder="e.g. 11/1 Christmas Homepage"
          maxlength="255"
          autocomplete="off"
          aria-required="true"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${uid}-name-error` : undefined}
          bind:this={nameRef}
          bind:value={name}
          oninput={() => (nameError = "")}
        />
        {#if nameError}
          <p id="{uid}-name-error" class="app-new-build-dialog__error" role="alert">{nameError}</p>
        {/if}
      </div>

      <div class="app-new-build-dialog__field">
        <label class="app-new-build-dialog__label" for="{uid}-golive">
          Planned go-live <span class="app-new-build-dialog__optional">(optional)</span>
        </label>
        <input
          id="{uid}-golive"
          class="app-new-build-dialog__input"
          type="date"
          min={minDate}
          bind:value={goesLive}
        />
      </div>
    </div>

    <!-- Brand -->
    <fieldset class="app-new-build-dialog__group">
      <legend class="app-new-build-dialog__label">Brand</legend>
      <div class="app-new-build-dialog__choices app-new-build-dialog__choices--two">
        {#each Object.entries(BRANDS) as [id, info] (id)}
          <label class="app-new-build-dialog__choice">
            <input
              class="app-new-build-dialog__radio"
              type="radio"
              name="{uid}-brand"
              value={id}
              checked={brand === id}
              onchange={() => (brand = id as BrandId)}
            />
            <span class="app-new-build-dialog__choice-main">
              <span class="app-new-build-dialog__dot" style:background-color={info.color} aria-hidden="true"></span>
              <span class="app-new-build-dialog__choice-title">{info.label}</span>
              {#if id === appState.brand}
                <span class="app-new-build-dialog__tag app-new-build-dialog__tag--accent">Current</span>
              {/if}
            </span>
          </label>
        {/each}
      </div>
    </fieldset>

    <!-- Page type -->
    <fieldset class="app-new-build-dialog__group">
      <legend class="app-new-build-dialog__label">Page type</legend>
      <div class="app-new-build-dialog__choices app-new-build-dialog__choices--three">
        {#each PAGE_TYPES as type (type.value)}
          <label class="app-new-build-dialog__choice" data-disabled={!type.available || undefined}>
            <input
              class="app-new-build-dialog__radio"
              type="radio"
              name="{uid}-type"
              value={type.value}
              disabled={!type.available}
              checked={pageType === type.value}
              onchange={() => (pageType = type.value)}
            />
            <span class="app-new-build-dialog__choice-main">
              <span class="app-new-build-dialog__choice-title">{type.label}</span>
              {#if !type.available}
                <span class="app-new-build-dialog__tag">Soon</span>
              {/if}
            </span>
            <span class="app-new-build-dialog__choice-hint">{PAGE_TYPE_HINTS[type.value]}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <!-- Start from -->
    <section class="app-new-build-dialog__group" aria-labelledby="{uid}-start-heading">
      <div class="app-new-build-dialog__start-head">
        <h3 id="{uid}-start-heading" class="app-new-build-dialog__label">Start from</h3>
        <p class="app-new-build-dialog__note">Copies sections and settings. Comments and history are not copied.</p>
      </div>

      <Tabs variant="enclosed" bind:value={source}>
        <div class="app-new-build-dialog__source-row">
          <TabList aria-label="Start from">
            <Tab value="templates">
              Templates <span class="app-new-build-dialog__count">{templates.length}</span>
            </Tab>
            <Tab value="builds">
              Builds <span class="app-new-build-dialog__count">{builds.length}{builds.length >= RESULT_LIMIT ? "+" : ""}</span>
            </Tab>
          </TabList>

          <div class="app-new-build-dialog__search">
            <Searchbox
              label={searchLabel}
              hideLabel
              placeholder={searchLabel}
              shape="rounded"
              buttonPosition="leading"
              buttonLabel="Search"
              status={resultText}
              bind:value={draft}
              onsearch={(event) => {
                // Enter must not submit the whole form.
                event.preventDefault();
                query = event.query;
              }}
            />
          </div>
        </div>

        <TabPanel value="templates" class="app-new-build-dialog__panel">
          <ul class="app-new-build-dialog__grid" aria-label="Templates">
            {#if showBlank}
              {@render startCard("blank", undefined, "Blank", "No sections", null)}
            {/if}
            {#each templates as template (template.id)}
              {@render startCard(
                "template",
                template.id,
                template.name,
                `${template.author ?? "Unknown"} · ${formatDate(template.updated_at)}`,
                template.thumbnail_url,
              )}
            {/each}
          </ul>
          {#if templatesState === "loading"}
            <p class="app-new-build-dialog__status" role="status">Loading templates…</p>
          {:else if templatesState === "error"}
            <p class="app-new-build-dialog__status app-new-build-dialog__status--error" role="alert">Couldn't load templates.</p>
          {:else if templates.length === 0 && query}
            <p class="app-new-build-dialog__status">No templates match “{query}”.</p>
          {/if}
        </TabPanel>

        <TabPanel value="builds" class="app-new-build-dialog__panel">
          {#if builds.length > 0}
            <ul class="app-new-build-dialog__grid" aria-label="Builds">
              {#each builds as build (build.id)}
                {@render startCard(
                  "build",
                  build.id,
                  build.name,
                  `${build.author ?? "Unknown"} · ${formatDate(build.updated_at)}`,
                  build.thumbnail_url,
                )}
              {/each}
            </ul>
          {/if}
          {#if buildsState === "loading"}
            <p class="app-new-build-dialog__status" role="status">Loading builds…</p>
          {:else if buildsState === "error"}
            <p class="app-new-build-dialog__status app-new-build-dialog__status--error" role="alert">Couldn't load builds.</p>
          {:else if builds.length === 0}
            <p class="app-new-build-dialog__status">
              {query ? `No builds match “${query}”.` : "No builds for this brand yet."}
            </p>
          {/if}
        </TabPanel>
      </Tabs>
    </section>

    {#if createError}
      <p class="app-new-build-dialog__error" role="alert">{createError}</p>
    {/if}
  </form>

  {#snippet footer()}
    <div class="app-new-build-dialog__actions">
      <Button variant="ghost" onclick={() => (open = false)} disabled={isCreating}>Cancel</Button>
      <Button color="primary" size="lg" type="submit" form={formId} loading={isCreating}>Create build</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  /* ── Variables ── */
  .app-new-build-dialog {
    --app-new-build-dialog-gap: 1.5rem;
    --app-new-build-dialog-accent-color: #2a508f;
    --app-new-build-dialog-selected-bg-color: #f1f5fd;
    --app-new-build-dialog-border-color: #d3d6dc;
    --app-new-build-dialog-divider-color: #e6e8ec;
    --app-new-build-dialog-text-muted: #5a6272;
    --app-new-build-dialog-error-color: #b22327;
    --app-new-build-dialog-focus-color: var(--wcag-ui-focus-color, #007acc);

    /* Fields and choices */
    --app-new-build-dialog-field-height: 3rem;
    --app-new-build-dialog-radius: .75rem;
    --app-new-build-dialog-choice-padding: .75rem 1rem;

    /* Template grid */
    --app-new-build-dialog-grid-min-column: 11rem;
    --app-new-build-dialog-grid-gap: 1rem;
    --app-new-build-dialog-grid-max-height: min(22rem, 38dvh);
    --app-new-build-dialog-thumb-aspect-ratio: 7 / 4;
    --app-new-build-dialog-thumb-bg-color: #f4f5f7;
    --app-new-build-dialog-thumb-band-color: #d9dce1;
    --app-new-build-dialog-thumb-dot-color: #c5c9d0;
  }

  /* ── Base ── */
  .app-new-build-dialog {
    display: grid;
    gap: var(--app-new-build-dialog-gap);
  }

  .app-new-build-dialog__row {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: 1rem;
  }

  .app-new-build-dialog__group {
    display: grid;
    gap: .75rem;
    min-width: 0;
    margin: 0;
    padding: 0;
    padding-block-start: var(--app-new-build-dialog-gap);
    border: none;
    border-block-start: 1px solid var(--app-new-build-dialog-divider-color);
  }

  /* ── Elements ── */
  .app-new-build-dialog__field {
    display: grid;
    gap: .5rem;
    align-content: start;
    min-width: 0;
  }

  .app-new-build-dialog__label {
    margin: 0;
    padding: 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    color: #212121;
  }

  .app-new-build-dialog__optional {
    font-weight: 400;
    color: var(--app-new-build-dialog-text-muted);
  }

  .app-new-build-dialog__input {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: var(--app-new-build-dialog-field-height);
    padding-inline: 1rem;
    border: 1px solid var(--app-new-build-dialog-border-color);
    border-radius: var(--app-new-build-dialog-radius);
    background: #fff;
    color: inherit;
    font: inherit;
  }

  .app-new-build-dialog__input::placeholder {
    color: #6b7280;
  }

  .app-new-build-dialog__error {
    margin: 0;
    font-size: .875rem;
    color: var(--app-new-build-dialog-error-color);
  }

  /* Radio inputs cover their card, hidden but still focusable, so a click anywhere on the card picks it. */
  .app-new-build-dialog__radio {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    appearance: none;
    cursor: inherit;
  }

  .app-new-build-dialog__choices {
    display: grid;
    gap: .75rem;
  }

  .app-new-build-dialog__choices--two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .app-new-build-dialog__choices--three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .app-new-build-dialog__choice {
    position: relative;
    display: grid;
    gap: .25rem;
    min-width: 0;
    padding: var(--app-new-build-dialog-choice-padding);
    border: 2px solid var(--app-new-build-dialog-border-color);
    border-radius: var(--app-new-build-dialog-radius);
    background: #fff;
    cursor: pointer;
  }

  .app-new-build-dialog__choice-main {
    display: flex;
    align-items: center;
    gap: .75rem;
    min-width: 0;
  }

  .app-new-build-dialog__choice-title {
    font-size: 1.0625rem;
    font-weight: 600;
  }

  .app-new-build-dialog__choice-hint {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--app-new-build-dialog-text-muted);
    font-size: .9375rem;
  }

  .app-new-build-dialog__dot {
    flex: none;
    width: .75rem;
    height: .75rem;
    border-radius: 50%;
  }

  /* Pushes to the end of the row: "Current", "Soon" */
  .app-new-build-dialog__tag {
    display: inline-flex;
    align-items: center;
    gap: .25rem;
    margin-inline-start: auto;
    padding: .125rem .625rem;
    border-radius: 9999px;
    background: #eceef2;
    color: #3f4654;
    font-size: .8125rem;
    font-weight: 600;
    line-height: 1.5;
    white-space: nowrap;
  }

  .app-new-build-dialog__tag svg {
    width: .75rem;
    height: .75rem;
    fill: currentColor;
  }

  .app-new-build-dialog__tag--accent {
    background: #dfe8f7;
    color: var(--app-new-build-dialog-accent-color);
  }

  .app-new-build-dialog__start-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: .25rem 1rem;
  }

  .app-new-build-dialog__note {
    margin: 0;
    color: var(--app-new-build-dialog-text-muted);
    font-size: .9375rem;
  }

  .app-new-build-dialog__source-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .75rem 1rem;
    margin-block-end: 1rem;
  }

  .app-new-build-dialog__search {
    flex: 1 1 14rem;
    min-width: 0;
  }

  .app-new-build-dialog__count {
    margin-inline-start: .375rem;
    color: var(--app-new-build-dialog-text-muted);
    font-variant-numeric: tabular-nums;
  }

  /* Tabs adds its own padding to a panel. The grid brings its own. */
  .app-new-build-dialog :global(.app-new-build-dialog__panel) {
    padding: 0;
  }

  .app-new-build-dialog__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--app-new-build-dialog-grid-min-column), 1fr));
    gap: var(--app-new-build-dialog-grid-gap);
    max-height: var(--app-new-build-dialog-grid-max-height);
    margin: 0;
    padding: .25rem;
    overflow-y: auto;
    list-style: none;
  }

  .app-new-build-dialog__card {
    position: relative;
    display: grid;
    gap: .625rem;
    align-content: start;
    height: 100%;
    box-sizing: border-box;
    padding: .625rem;
    border: 2px solid var(--app-new-build-dialog-border-color);
    border-radius: var(--app-new-build-dialog-radius);
    background: #fff;
    cursor: pointer;
  }

  .app-new-build-dialog__thumb {
    position: relative;
    display: grid;
    grid-template-rows: 45% 1fr;
    aspect-ratio: var(--app-new-build-dialog-thumb-aspect-ratio);
    overflow: hidden;
    border: 1px solid var(--app-new-build-dialog-divider-color);
    border-radius: .5rem;
    background: var(--app-new-build-dialog-thumb-bg-color);
  }

  .app-new-build-dialog__thumb-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
  }

  .app-new-build-dialog__thumb-band {
    background: var(--app-new-build-dialog-thumb-band-color);
  }

  .app-new-build-dialog__thumb-dots {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: .5rem;
    background: #fff;
  }

  .app-new-build-dialog__thumb-dots span {
    width: .75rem;
    height: .75rem;
    border-radius: 50%;
    background: var(--app-new-build-dialog-thumb-dot-color);
  }

  .app-new-build-dialog__thumb--blank {
    display: grid;
    place-items: center;
    background: #fff;
  }

  .app-new-build-dialog__blank-plus {
    display: grid;
    place-items: center;
    width: calc(100% - 1.5rem);
    height: calc(100% - 1.5rem);
    border: 2px dashed #b4b9c3;
    border-radius: .5rem;
    color: #4f5665;
  }

  .app-new-build-dialog__blank-plus svg {
    width: 1.5rem;
    height: 1.5rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }

  .app-new-build-dialog__card-body {
    display: grid;
    gap: .125rem;
    min-width: 0;
  }

  .app-new-build-dialog__card-title {
    display: flex;
    align-items: center;
    gap: .5rem;
    min-width: 0;
  }

  .app-new-build-dialog__card-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  .app-new-build-dialog__card-meta {
    color: var(--app-new-build-dialog-text-muted);
    font-size: .9375rem;
  }

  .app-new-build-dialog__status {
    margin: 0;
    padding-block: 1.5rem;
    text-align: center;
    color: var(--app-new-build-dialog-text-muted);
  }

  .app-new-build-dialog__status--error {
    color: var(--app-new-build-dialog-error-color);
  }

  .app-new-build-dialog__actions {
    display: flex;
    align-items: center;
    gap: .75rem;
    width: fit-content;
    margin-inline-start: auto;
  }

  /* ── States ── */
  .app-new-build-dialog__input:focus-visible {
    outline: 2px solid var(--app-new-build-dialog-accent-color);
    outline-offset: 0;
    border-color: var(--app-new-build-dialog-accent-color);
  }

  .app-new-build-dialog__input[aria-invalid="true"] {
    border-color: var(--app-new-build-dialog-error-color);
  }

  .app-new-build-dialog__choice:has(:checked),
  .app-new-build-dialog__card:has(:checked) {
    border-color: var(--app-new-build-dialog-accent-color);
    background: var(--app-new-build-dialog-selected-bg-color);
  }

  .app-new-build-dialog__choice:has(:focus-visible),
  .app-new-build-dialog__card:has(:focus-visible) {
    outline: 2px solid var(--app-new-build-dialog-focus-color);
    outline-offset: 2px;
  }

  .app-new-build-dialog__choice:not(:has(:checked), [data-disabled]):hover,
  .app-new-build-dialog__card:not(:has(:checked)):hover {
    border-color: #98a2b8;
  }

  .app-new-build-dialog__choice[data-disabled] {
    border-color: var(--app-new-build-dialog-divider-color);
    color: #7b8190;
    cursor: not-allowed;
  }

  /* ── Layouts ── */
  @media (max-width: 40rem) {
    .app-new-build-dialog__row,
    .app-new-build-dialog__choices--two,
    .app-new-build-dialog__choices--three {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* ── Accessibility ── */
  @media (forced-colors: active) {
    .app-new-build-dialog__choice:has(:checked),
    .app-new-build-dialog__card:has(:checked) {
      outline: 2px solid Highlight;
    }
  }
</style>
