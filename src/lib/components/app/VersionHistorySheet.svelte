<script lang="ts">
  import type { RootNode } from "#lib/components/page-tree.types.ts";
  import type { BuildVersionRow } from "#lib/schema/build-versions.ts";
  import {
    listBuildVersions,
    getBuildVersion,
    nameBuildVersion,
    deleteBuildVersion,
    restoreBuildVersion,
  } from "#lib/api/build-versions.remote.ts";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import Sheet from "#lib/components/wcag-ui/Sheet.svelte";
  import Textfield from "#lib/components/wcag-ui/Textfield.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import AppMenu from "./AppMenu.svelte";
  import { getAppState } from "./app-state.svelte";
  import { reportClient } from "#lib/utils/report-client.ts";

  export type RestoredVersion = { version: number; status: string; content: RootNode };

  type Props = {
    open: boolean;
    buildId: string | null;
    buildName: string;
    /** The version the editor is at. When it changes while the sheet is open, the list reloads. */
    currentVersion: number;
    /** The editor has edits that are not saved. Restoring waits until they are. */
    dirty?: boolean;
    /** Someone else is editing, so versions can be looked at and previewed but not changed. */
    readonly?: boolean;
    /** The build's status. In Review, Approved and Ready go back to Draft when a version is restored, and the sheet says so. */
    status: string;
    /** The editor should show the restored version. Throw nothing; failures are shown in the sheet. */
    onrestored: (restored: RestoredVersion) => void;
  };

  let { open = $bindable(false), buildId, buildName, currentVersion, dirty = false, readonly = false, status: buildStatus, onrestored }: Props = $props();

  const appState = getAppState();

  const uid = $props.id();

  // ── Feedback ──
  // A line under the title that stays until something else replaces it, so it can be read at any pace.
  let message = $state<{ text: string; isError: boolean } | null>(null);
  function report(text: string, isError = false) {
    message = { text, isError };
  }
  function errorText(error: unknown, fallback: string): string {
    return (error as { body?: { message?: string } })?.body?.message ?? fallback;
  }

  // ── Loading ──
  let versions = $state<BuildVersionRow[]>([]);
  let loaded = $state(false);
  let loadFailed = $state(false);

  $effect(() => {
    if (!open || !buildId) return;
    const id = buildId;
    void currentVersion; // A save moves the build on, so the list is read again.
    let stale = false;

    loadFailed = false;
    (async () => {
      try {
        // Remote queries are cached by their arguments, so ask for fresh rows each time.
        const request = listBuildVersions({ id });
        await request.refresh();
        const rows = await request;
        if (stale) return;
        versions = rows;
        loaded = true;
      } catch (error) {
        console.error("Failed to load version history", error);
        if (!stale) loadFailed = true;
      }
    })();

    return () => {
      stale = true;
    };
  });

  // A different build starts with a clean sheet.
  $effect(() => {
    void buildId;
    loaded = false;
    versions = [];
    selected = null;
    message = null;
    filter = "all";
    expandedRuns = {};
  });

  // ── Filter and grouping ──
  // Saved is what someone did on purpose: named, saved by hand, a status change, a restore. Auto-saves are the rest.
  let filter = $state<"all" | "saved">("all");
  const isSaved = (row: BuildVersionRow) => Boolean(row.name) || ["manual", "status", "restore", "created"].includes(row.kind);
  const shown = $derived(filter === "saved" ? versions.filter(isSaved) : versions);

  function dayLabel(iso: string): string {
    const date = new Date(iso);
    const today = new Date();
    const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.round((startOf(today) - startOf(date)) / 86_400_000);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: date.getFullYear() === today.getFullYear() ? undefined : "numeric" });
  }

  function timeLabel(iso: string): string {
    return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }

  // Two or more auto-saves in a row fold into one line, so the list reads as the saves that matter.
  type Item = { kind: "row"; row: BuildVersionRow } | { kind: "run"; rows: BuildVersionRow[] };
  let expandedRuns = $state<Record<number, boolean>>({});

  const foldable = (row: BuildVersionRow) => row.kind === "auto" && !row.name && !row.isCurrent;

  function fold(rows: BuildVersionRow[]): Item[] {
    const items: Item[] = [];
    let run: BuildVersionRow[] = [];
    const flush = () => {
      if (run.length > 1) items.push({ kind: "run", rows: run });
      else run.forEach((row) => items.push({ kind: "row", row }));
      run = [];
    };
    for (const row of rows) {
      if (foldable(row)) run.push(row);
      else {
        flush();
        items.push({ kind: "row", row });
      }
    }
    flush();
    return items;
  }

  const groups = $derived.by(() => {
    const out: { label: string; rows: BuildVersionRow[] }[] = [];
    for (const row of shown) {
      const label = dayLabel(row.at);
      const last = out[out.length - 1];
      if (last?.label === label) last.rows.push(row);
      else out.push({ label, rows: [row] });
    }
    return out.map((group) => ({ label: group.label, items: fold(group.rows) }));
  });

  const isMac = $derived(typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform));

  function title(row: BuildVersionRow): string {
    if (row.name) return row.name;
    if (row.isCurrent) return "Current version";
    switch (row.kind) {
      case "created": return "Created";
      case "earlier": return "Earlier version";
      case "auto": return "Auto-saved";
      case "manual": return `Saved with ${isMac ? "⌘ S" : "Ctrl S"}`;
      case "status": return "Status changed";
      case "restore": return "Restored";
    }
  }

  // The line under the author. A named version also says what it is.
  function detail(row: BuildVersionRow): string | null {
    if (row.summary) return row.summary;
    return row.name ? "Named version" : null;
  }

  // A star marks what someone kept on purpose: a name, or a save by hand.
  const starred = (row: BuildVersionRow) => Boolean(row.name) || row.kind === "manual";

  // ── Avatars ──
  const AVATAR_COLORS = ["#a64d8f", "#2b7a4b", "#264a91", "#b45f06", "#6a4fb3", "#1f7a8c"];
  function avatarColor(id: string | null): string {
    let hash = 0;
    for (const char of id ?? "") hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return AVATAR_COLORS[hash % AVATAR_COLORS.length];
  }
  function initial(row: BuildVersionRow): string {
    return (row.authorName?.trim()[0] ?? "?").toUpperCase();
  }
  // "Samantha Ortiz" becomes "Samantha O."
  function shortName(name: string | null): string {
    if (!name) return "Someone";
    const [first, ...rest] = name.trim().split(/\s+/);
    return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
  }

  // ── Selection and actions ──
  let selected = $state<number | null>(null);
  let working = $state(false);
  let confirmingDelete = $state(false);
  let naming = $state(false);
  let draftName = $state("");
  let moreRef = $state<HTMLButtonElement | null>(null);

  function select(row: BuildVersionRow) {
    selected = selected === row.version ? null : row.version;
    confirmingDelete = false;
    naming = false;
  }

  const restoreBlocked = $derived(readonly || dirty);
  const resetsStatus = $derived(["In Review", "Approved", "Ready"].includes(buildStatus));

  /** Restores a version and hands it to the editor. Throws with a message that can be shown as it is. */
  async function doRestore(row: BuildVersionRow): Promise<void> {
    if (!buildId) throw new Error("There is no build open.");
    if (readonly) throw new Error("Someone else is editing this build.");
    if (dirty) throw new Error("You have unsaved changes. Save them first, then restore.");
    try {
      const result = await restoreBuildVersion({ id: buildId, version: row.version, baseVersion: currentVersion });
      onrestored({ version: result.version, status: result.status, content: result.content as RootNode });
    } catch (error) {
      console.error("Failed to restore", error);
      reportClient(error, "save.restore-version", { buildId, version: row.version, baseVersion: currentVersion });
      throw new Error(errorText(error, "Couldn't restore that version."));
    }
  }

  async function restore(row: BuildVersionRow) {
    if (working) return;
    working = true;
    report("Restoring…");
    try {
      await doRestore(row);
      report(row.name ? `Restored “${row.name}”.` : "Restored. It is now the current version.");
    } catch (error) {
      report((error as Error).message, true);
    } finally {
      working = false;
    }
  }

  // Shows the version in the editor's own preview, with a banner to restore it or go back, and gets the sheet out of the way.
  async function preview(row: BuildVersionRow) {
    if (!buildId || working) return;
    working = true;
    report("Loading the preview…");
    try {
      const request = getBuildVersion({ id: buildId, version: row.version });
      await request.refresh();
      const { content } = await request;
      appState.startVersionPreview({
        version: row.version,
        title: row.name ?? title(row),
        at: row.at,
        tree: content as RootNode,
        restore: () => doRestore(row),
        browse: () => {
          appState.endVersionPreview();
          open = true;
        },
      });
      message = null;
      open = false;
    } catch (error) {
      console.error("Failed to load the version", error);
      report(errorText(error, "Couldn't load that version."), true);
    } finally {
      working = false;
    }
  }

  function startNaming(row: BuildVersionRow) {
    draftName = row.name ?? "";
    naming = true;
    confirmingDelete = false;
  }

  async function commitName(row: BuildVersionRow, next: string | null) {
    if (!buildId || working) return;
    const name = next?.trim() || null;
    if (name === row.name) {
      naming = false;
      return;
    }
    working = true;
    try {
      await nameBuildVersion({ id: buildId, version: row.version, name });
      versions = versions.map((item) => (item.version === row.version ? { ...item, name } : item));
      naming = false;
      report(name ? "Named." : "Name removed.");
    } catch (error) {
      console.error("Failed to name the version", error);
      report(errorText(error, "Couldn't save the name."), true);
    } finally {
      working = false;
    }
  }

  async function remove(row: BuildVersionRow) {
    if (!buildId || working) return;
    working = true;
    try {
      await deleteBuildVersion({ id: buildId, version: row.version });
      versions = versions.filter((item) => item.version !== row.version);
      selected = null;
      confirmingDelete = false;
      report("Version deleted.");
    } catch (error) {
      console.error("Failed to delete the version", error);
      report(errorText(error, "Couldn't delete that version."), true);
    } finally {
      working = false;
    }
  }
</script>

{#snippet actions(row: BuildVersionRow)}
  <div class="app-version-history__actions">
    {#if naming}
      <div class="app-version-history__name-row">
        <Textfield
          label="Version name"
          shape="curved"
          bind:value={draftName}
          maxlength={100}
          onkeydown={(event: KeyboardEvent) => {
            if (event.key === "Enter") commitName(row, draftName);
            if (event.key === "Escape") {
              event.stopPropagation();
              naming = false;
            }
          }}
        />
        <div class="app-version-history__button-row">
          <Button size="sm" color="primary" disabled={working || !draftName.trim()} onclick={() => commitName(row, draftName)}>Save name</Button>
          <Button size="sm" variant="ghost" color="neutral" onclick={() => (naming = false)}>Cancel</Button>
        </div>
      </div>
    {:else if confirmingDelete}
      <p class="app-version-history__confirm">Delete this version? It can't be brought back.</p>
      <div class="app-version-history__button-row">
        <Button size="sm" color="danger" disabled={working} onclick={() => remove(row)}>Delete</Button>
        <Button size="sm" variant="ghost" color="neutral" onclick={() => (confirmingDelete = false)}>Cancel</Button>
      </div>
    {:else}
      <div class="app-version-history__button-row">
        {#if !row.isCurrent}
          <Button size="sm" variant="outlined" color="neutral" disabled={working} onclick={() => preview(row)}>Preview</Button>
          <Button size="sm" variant="outlined" color="neutral" disabled={restoreBlocked || working} onclick={() => restore(row)}>Restore</Button>
        {:else if readonly}
          <span class="app-version-history__hint">This is the version on screen.</span>
        {/if}
        {#if !readonly}
          <Button bind:ref={moreRef} size="sm" variant="ghost" color="neutral" shape="rounded-square" aria-label="More actions for this version">
            <Icon><use href="#dots-vertical" /></Icon>
          </Button>
        {/if}
      </div>
      {#if !row.isCurrent}
        {#if dirty && !readonly}
          <p class="app-version-history__hint">You have unsaved changes. Save them first, then restore.</p>
        {:else if resetsStatus && !readonly}
          <p class="app-version-history__hint">Restoring moves this build from {buildStatus} back to Draft.</p>
        {/if}
      {/if}
      {#if moreRef && !readonly}
        <AppMenu anchor={moreRef} placement="bottom-end">
          <MenuItem onclick={() => startNaming(row)}>{row.name ? "Rename" : "Name this version"}</MenuItem>
          {#if row.name}
            <MenuItem onclick={() => commitName(row, null)}>Remove name</MenuItem>
          {/if}
          {#if !row.isCurrent}
            <MenuItem onclick={() => (confirmingDelete = true)}>Delete…</MenuItem>
          {/if}
        </AppMenu>
      {/if}
    {/if}
  </div>
{/snippet}

{#snippet card(row: BuildVersionRow)}
  <div class={["app-version-history__card", selected === row.version && "app-version-history__card--selected"]}>
    <button type="button" class="app-version-history__card-button" aria-expanded={selected === row.version} onclick={() => select(row)}>
      <span class="app-version-history__avatar" style:background={avatarColor(row.authorId)} aria-hidden="true">{initial(row)}</span>
      <span class="app-version-history__text">
        <span class="app-version-history__title">
          {#if starred(row)}
            <svg class="app-version-history__star" viewBox="0 0 24 24" aria-label={row.name ? "Named" : "Saved on purpose"} role="img"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" /></svg>
          {/if}
          {title(row)}
        </span>
        <span class="app-version-history__meta">{shortName(row.authorName)} · {timeLabel(row.at)}</span>
        {#if detail(row)}<span class="app-version-history__detail">{detail(row)}</span>{/if}
      </span>
      {#if row.isCurrent}<span class="app-version-history__pill">Current</span>{/if}
    </button>
    {#if selected === row.version}
      {@render actions(row)}
    {/if}
  </div>
{/snippet}

<Sheet bind:open placement="right" title="Version history" class="app-version-history">
  <p class="app-version-history__build-name" title={buildName}>{buildName}</p>

  <div class="app-version-history__filters" role="group" aria-label="Show">
    <button type="button" class="app-version-history__filter" aria-pressed={filter === "all"} onclick={() => (filter = "all")}>All</button>
    <button type="button" class="app-version-history__filter" aria-pressed={filter === "saved"} onclick={() => (filter = "saved")}>Saved</button>
  </div>

  <!-- Persistent: it stays until another message replaces it. -->
  <p class={["app-version-history__status", message?.isError && "app-version-history__status--error"]} role="status">
    {message?.text ?? ""}
  </p>

  {#if loadFailed}
    <p class="app-version-history__empty">Couldn't load the history. Close this and open it again.</p>
  {:else if !loaded}
    <p class="app-version-history__empty">Loading…</p>
  {:else if shown.length === 0}
    <p class="app-version-history__empty">Nothing saved on purpose yet. Saves by hand, status changes and named versions show here.</p>
  {:else}
    {#each groups as group (group.label)}
      <section class="app-version-history__group" aria-labelledby="{uid}-{group.label}">
        <h3 class="app-version-history__day" id="{uid}-{group.label}">{group.label}</h3>
        <ul class="app-version-history__list">
          {#each group.items as item (item.kind === "row" ? item.row.version : `run-${item.rows[0].version}`)}
            <li>
              {#if item.kind === "row"}
                {@render card(item.row)}
              {:else}
                {@const first = item.rows[0]}
                {@const last = item.rows[item.rows.length - 1]}
                {@const isOpen = expandedRuns[first.version] || item.rows.some((row) => row.version === selected)}
                <div class="app-version-history__run">
                  <button
                    type="button"
                    class="app-version-history__run-button"
                    aria-expanded={isOpen}
                    onclick={() => (expandedRuns[first.version] = !isOpen)}
                  >
                    <span class="app-version-history__run-text">
                      <span class="app-version-history__run-title">{item.rows.length} auto-saves</span>
                      <span class="app-version-history__meta">{timeLabel(last.at)} – {timeLabel(first.at)}</span>
                    </span>
                    <span class={["app-version-history__chevron", isOpen && "app-version-history__chevron--open"]} aria-hidden="true">
                      <Icon size={20}><use href="#chevron-down" /></Icon>
                    </span>
                  </button>
                  {#if isOpen}
                    <ul class="app-version-history__list app-version-history__list--nested">
                      {#each item.rows as row (row.version)}
                        <li>{@render card(row)}</li>
                      {/each}
                    </ul>
                  {/if}
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  {/if}

  <p class="app-version-history__footnote">
    Auto-saves within 5 minutes of each other are combined, and deleted after 90 days. Saves, status changes, restores and named versions are kept until you delete them.
  </p>
</Sheet>

<style>
  /* ── Variables ── */
  :root {
    --app-version-history-width: 27rem;
    --app-version-history-muted-color: #5d5d5d;
    --app-version-history-border-color: #e1e3e8;
    --app-version-history-selected-border-color: #264a91;
    --app-version-history-selected-bg-color: #f1f4fc;
    --app-version-history-chip-bg-color: #eceef1;
    --app-version-history-chip-pressed-bg-color: #264a91;
    --app-version-history-pill-bg-color: #dff3e4;
    --app-version-history-pill-color: #1c5c30;
    --app-version-history-star-color: #e08a00;
    --app-version-history-error-color: #b22327;
  }

  /* ── Base ── */
  :global(.app-version-history) {
    --wcag-ui-sheet-side-width: var(--app-version-history-width);
  }

  :global(.app-version-history .wcag-ui-sheet__title) {
    font-size: var(--app-heading-page-size, 1.5rem);
    font-weight: var(--app-heading-weight, 700);
  }

  /* ── Elements ── */
  .app-version-history__build-name {
    margin: 0;
    padding-inline: 1.5rem;
    padding-block-end: .75rem;
    overflow: hidden;
    color: var(--app-version-history-muted-color);
    font-size: .9375rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-version-history__filters {
    display: flex;
    gap: .5rem;
    padding-inline: 1.5rem;
  }

  .app-version-history__filter {
    padding: .375rem 1rem;
    border: 0;
    border-radius: 999px;
    background: var(--app-version-history-chip-bg-color);
    color: #1d1b20;
    font: inherit;
    font-size: .9375rem;
    font-weight: 600;
    cursor: pointer;
  }

  .app-version-history__filter[aria-pressed="true"] {
    background: var(--app-version-history-chip-pressed-bg-color);
    color: #fff;
  }

  .app-version-history__filter:focus-visible,
  .app-version-history__card-button:focus-visible {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
  }

  /* Always takes its line, so a message appearing doesn't push the list down. */
  .app-version-history__status {
    min-height: 1.25rem;
    margin: 0;
    padding-inline: 1.5rem;
    padding-block: .5rem;
    font-size: .875rem;
    font-weight: 600;
  }

  .app-version-history__status--error {
    color: var(--app-version-history-error-color);
  }

  .app-version-history__empty {
    margin: 0;
    padding: 1rem 1.5rem;
    color: var(--app-version-history-muted-color);
    font-size: .9375rem;
  }

  .app-version-history__group {
    padding-inline: 1.5rem;
  }

  .app-version-history__day {
    margin: .75rem 0 .5rem;
    color: #4b4b4b;
    font-size: .8125rem;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
  }

  .app-version-history__list {
    display: flex;
    flex-direction: column;
    gap: .625rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .app-version-history__card {
    border: 1px solid var(--app-version-history-border-color);
    border-radius: .875rem;
    background: #fff;
  }

  .app-version-history__card--selected {
    border: 2px solid var(--app-version-history-selected-border-color);
    background: var(--app-version-history-selected-bg-color);
  }

  .app-version-history__card-button {
    display: flex;
    align-items: flex-start;
    gap: .875rem;
    width: 100%;
    padding: .875rem 1rem;
    border: 0;
    border-radius: inherit;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .app-version-history__avatar {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: 2.5rem;
    block-size: 2.5rem;
    border-radius: 50%;
    color: #fff;
    font-weight: 700;
  }

  .app-version-history__text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: .125rem;
    min-width: 0;
  }

  .app-version-history__title {
    display: flex;
    align-items: center;
    gap: .375rem;
    font-size: 1.0625rem;
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .app-version-history__star {
    flex: none;
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: var(--app-version-history-star-color);
  }

  .app-version-history__meta,
  .app-version-history__detail {
    color: var(--app-version-history-muted-color);
    font-size: .9375rem;
  }

  .app-version-history__detail {
    color: #2c2c2c;
    padding-block-start: .375rem;
  }

  .app-version-history__pill {
    flex: none;
    padding: .25rem .75rem;
    border-radius: 999px;
    background: var(--app-version-history-pill-bg-color);
    color: var(--app-version-history-pill-color);
    font-size: .875rem;
    font-weight: 700;
  }

  .app-version-history__actions {
    padding: 0 1rem 1rem;
  }

  .app-version-history__button-row {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem;
  }

  .app-version-history__name-row {
    display: flex;
    flex-direction: column;
    gap: .5rem;
  }

  .app-version-history__confirm,
  .app-version-history__hint {
    margin: .5rem 0 0;
    color: var(--app-version-history-muted-color);
    font-size: .875rem;
  }

  .app-version-history__confirm {
    margin-block-start: 0;
    margin-block-end: .5rem;
  }

  .app-version-history__footnote {
    margin: 1rem 0 0;
    padding-inline: 1.5rem;
    padding-block-end: 1.5rem;
    color: var(--app-version-history-muted-color);
    font-size: .9375rem;
  }

  .app-version-history__run {
    border: 1px dashed var(--app-version-history-border-color);
    border-radius: .875rem;
  }

  .app-version-history__run-button {
    display: flex;
    align-items: center;
    gap: .75rem;
    width: 100%;
    padding: .75rem 1rem;
    border: 0;
    border-radius: inherit;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .app-version-history__run-button:focus-visible {
    outline: 2px solid var(--wcag-ui-focus-color, #007acc);
    outline-offset: 2px;
  }

  .app-version-history__run-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .app-version-history__run-title {
    font-size: 1rem;
    font-weight: 700;
  }

  .app-version-history__chevron {
    display: inline-flex;
    transition: transform .15s;
  }

  .app-version-history__chevron--open {
    transform: rotate(180deg);
  }

  .app-version-history__list--nested {
    padding: 0 .5rem .5rem;
  }
</style>
