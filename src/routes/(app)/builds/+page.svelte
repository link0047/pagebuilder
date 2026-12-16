<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { getBuild, getBuildHead, getBuildList, updateBuild, watchBuildList } from "#lib/api/builds.remote.ts";
  import {
    archiveBuildAction,
    deleteBuildAction,
    duplicateBuildAction,
    openBuildAction,
    restoreBuildAction,
  } from "#lib/api/builds.actions.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { filtersFromParams, filtersToParams, VIEWER_SCOPES, type StartingPoint } from "#lib/components/app/build-filters.ts";
  import { savePreference } from "#lib/api/settings.remote.js";
  import { reportClientMessage, reasonOf } from "#lib/utils/report-client.ts";
  import type { Filters, SortKey } from "#lib/components/app/build-filters.ts";
  import type { Build, BuildAction, ViewMode } from "#lib/components/app/build.types.ts";
  import type { BrandId, BuildListItem } from "#lib/types/builds.types.ts";
  import type { RootNode } from "#lib/components/types.ts";
  import BuildManager from "#lib/components/app/BuildManager.svelte";
  import BuildSettingsSheet from "#lib/components/app/BuildSettingsSheet.svelte";
  import NewBuildDialog from "#lib/components/app/NewBuildDialog.svelte";
  import SaveAsTemplateDialog, { type TemplateSource } from "#lib/components/app/library/SaveAsTemplateDialog.svelte";
  import Banner from "#lib/components/wcag-ui/Banner.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import ShareBuildDialog from "#lib/components/app/ShareBuildDialog.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";

  const appState = getAppState();

  // ── Data ──
  // BuildManager scopes, filters and sorts the whole list in the browser, so this loads all of it:
  // pages through the keyset cursor until a page comes back short (capped).
  const PAGE_SIZE = 100;
  const MAX_BUILDS = 1000;

  let items = $state<BuildListItem[]>([]);
  let loadState = $state<"loading" | "ready" | "error">("loading");

  // `silent` refreshes after an action without swapping the list for the loading message.
  // `refresh` asks the server again instead of returning the cached rows. A silent load always does. Opening the page
  // does too, so a build you just left shows its new status, name and thumbnail.
  async function loadAll(silent = false, refresh = silent) {
    if (!silent) loadState = "loading";
    try {
      const all: BuildListItem[] = [];
      let cursor: { created_at: string; id: string } | undefined;
      while (all.length < MAX_BUILDS) {
        const request = getBuildList({ limit: PAGE_SIZE, cursor });
        // Remote queries are cached by their arguments, so asking again returns the old rows.
        // After an action the cache has to be refreshed first, or the list never changes.
        if (refresh) await request.refresh();
        const rows = await request;
        all.push(...rows);
        if (rows.length < PAGE_SIZE) break;
        const last = rows[rows.length - 1];
        cursor = { created_at: last.created_at, id: last.id };
      }
      items = all;
      loadState = "ready";
    } catch (error) {
      console.error("Failed to load builds:", error);
      if (!silent) loadState = "error";
      else notify("Couldn't refresh the list. Reload the page.");
    }
  }

  // ── Live updates ──
  // The server streams the list whenever something in it changes: a lock taken or let go, a status, a name, a new
  // picture, a build added or removed. Each value is the whole list, so the latest one simply replaces `items` and
  // nobody has to refresh. It waits for the first load, which is what the page shows meanwhile.
  $effect(() => {
    const iterator = (watchBuildList() as unknown as AsyncIterable<BuildListItem[]>)[Symbol.asyncIterator]();
    let closed = false;

    (async () => {
      try {
        while (!closed) {
          const next = await iterator.next();
          if (next.done || closed) break;
          if (untrack(() => loadState) === "ready") items = next.value;
        }
      } catch (error) {
        if (!closed) {
          console.error("Live updates for the builds list stopped:", error);
          reportClientMessage("Live updates for the builds list stopped", "live.build-list", { reason: reasonOf(error) });
        }
      }
    })();

    // Leaving the page closes the stream, so the server stops checking for it.
    return () => {
      closed = true;
      void iterator.return?.();
    };
  });

  // The database row, in the shape BuildManager takes.
  function toBuild(row: BuildListItem): Build {
    return {
      id: row.id,
      name: row.name,
      brand: row.brand,
      status: row.status,
      pageType: row.build_type,
      createdBy: row.author ?? "Unknown",
      lastEditedBy: row.updated_by_name ?? row.author ?? "Unknown",
      updatedAt: row.updated_at,
      // The `?? null` and `!!` guards matter: a field the server did not return is undefined, and
      // `undefined !== null` is true, which once marked every build as archived.
      lastCopiedToCmsAt: row.last_copied_to_cms_at ?? null,
      changesSinceCopy: row.changes_since_copy ?? 0,
      goesLiveAt: row.goes_live_at ?? null,
      // Only a live lock counts. A stale one is shown as free, as acquireLock treats it.
      lockedBy: row.lock_active ? (row.locked_by_name ?? "another user") : null,
      isTemplate: !!row.is_template,
      // A deleted build counts as archived too, so its menu offers Restore, not Archive.
      archived: !!row.archived_at || !!row.deleted_at,
      deletedAt: row.deleted_at ?? null,
      thumbnail: row.thumbnail_url ?? null,
    };
  }

  // Someone who can't edit has no builds of their own and no templates to start from, so those tabs are left out, and
  // so are deleted builds, which only Restore could act on.
  // Until the person is known (a moment after a reload) the page assumes they can, so editors don't see the tabs
  // change.
  const canEdit = $derived(!appState.userResolved || appState.can("edit"));
  const scopes = $derived(canEdit ? undefined : VIEWER_SCOPES);
  const builds = $derived(items.filter((row) => canEdit || !row.deleted_at).map(toBuild));
  const byId = $derived(new Map(items.map((row) => [row.id, row])));

  const currentUser = $derived(appState.user?.name ?? "");
  // The build you were last editing: one you still hold a live lock on.
  const resume = $derived(
    currentUser ? (builds.find((b) => !b.deletedAt && b.lockedBy === currentUser) ?? null) : null,
  );

  // ── URL state ──
  // Filters, sort and view mode live in the address bar, so a refresh or a shared link opens the same list.
  // page.url.searchParams is read-only, so copy it for filtersFromParams.
  //
  // The list starts as the person last left it: their saved view and sort, and their default brand. The address
  // wins when it names one, so a shared link still opens as it was shared. Search, status filters and the tabs
  // always start clear. Read once, so the address stays consistent while this page is open.
  const start: StartingPoint = {
    view: appState.preferences?.buildsView ?? "list",
    sort: appState.preferences?.buildsSort ?? "updated",
    brand: appState.preferences?.defaultBrandFilter ?? "all",
  };
  const initial = filtersFromParams(
    new URLSearchParams(page.url.search),
    start,
    !appState.userResolved || appState.can("edit") ? undefined : VIEWER_SCOPES,
  );

  let filters = $state<Filters>(initial.filters);
  let sort = $state<SortKey>(initial.sort);
  let viewMode = $state<ViewMode>(initial.view);

  const search = $derived(filtersToParams(filters, sort, viewMode, start).toString());

  // Remember a change of view or sort. The first run is the starting value (which may have come from a shared link),
  // so it is skipped: opening someone's link never changes your own saved view.
  let startedUp = false;
  $effect(() => {
    const view = viewMode;
    const order = sort;
    untrack(() => {
      if (!startedUp) {
        startedUp = true;
        return;
      }
      const saved = appState.preferences;
      if (!saved) return;
      if (view !== saved.buildsView) remember("buildsView", view);
      if (order !== saved.buildsSort) remember("buildsSort", order);
    });
  });

  function remember(key: "buildsView" | "buildsSort", value: string) {
    const saved = appState.preferences;
    if (!saved) return;
    // The app's copy changes first, so a second change compares against the right value. A failed save only means
    // it isn't remembered next time, so it is logged and nothing is shown.
    appState.setPreferences({ ...saved, [key]: value });
    savePreference({ key, value } as Parameters<typeof savePreference>[0]).catch((error) => {
      console.error("Failed to remember the builds view", key, error);
    });
  }

  // Runs only when `search` changes. Reading page.url or page.state here would make the effect depend on the
  // very thing it updates, and it would loop until the browser throttled it.
  $effect(() => {
    const next = untrack(() => page.url.pathname) + (search ? `?${search}` : "");
    if (next === window.location.pathname + window.location.search) return;
    // Shallow: updates the address bar without running any load functions, so nothing reloads.
    goto(next, { shallow: true, replace: true });
  });

  // ── Actions ──
  let isNewBuildOpen = $state(false);
  // Build settings for a build that is not open in the editor.
  let settingsId = $state<string | null>(null);
  let isSettingsOpen = $state(false);
  let pendingDelete = $state<BuildListItem | null>(null);
  // Save as template, from a build in the list: its last saved version and its own thumbnail.
  let isTemplateOpen = $state(false);
  let templateSource = $state.raw<TemplateSource | null>(null);
  let isDeleteOpen = $state(false);
  // Share: the link and its QR code.
  let shareRow = $state<BuildListItem | null>(null);
  let isShareOpen = $state(false);
  let isDeleting = $state(false);
  // Why the last delete failed, shown inside the dialog so it can't be missed.
  let deleteError = $state("");

  // The person who made a build and admins can delete it. created_by is empty once that person's account is gone,
  // which leaves admins. The server checks the same rule, so this only decides what to say before asking.
  const canDeleteRow = (row: BuildListItem) => appState.role === "admin" || (!!row.created_by && row.created_by === appState.user?.id);

  function deleteBlockedReason(row: BuildListItem): string {
    return row.created_by
      ? `Only ${row.author ?? "the person who created it"} or an admin can delete this build.`
      : "The person who created this build no longer has an account, so only an admin can delete it.";
  }

  // Feedback for what someone just did (a link copied, a build archived, a failure). It stays until it is closed:
  // a message that disappears on a timer can leave before a screen reader has read it, or before anyone has.
  let message = $state<string | null>(null);

  async function notify(text: string) {
    // Clear first so the same message twice is announced twice
    message = null;
    await tick();
    message = text;
  }

  function failureMessage(error: unknown, row: BuildListItem, fallback: string) {
    const status = (error as { status?: number })?.status;
    if (status === 423) return `This build is being edited by ${row.locked_by_name ?? "another user"}`;
    if (status === 403) return "Only the person who created this build, or an admin, can delete it.";
    if (status === 404) return "This build no longer exists. The list has been refreshed.";
    return fallback;
  }

  // The row follows the list, so a rename shows in the sheet once the list has refreshed.
  const settingsRow = $derived(settingsId ? (byId.get(settingsId) ?? null) : null);
  // Someone else is editing it: show the settings, change nothing.
  const settingsReadonly = $derived(
    Boolean(settingsRow?.lock_active && settingsRow.locked_by !== appState.user?.id)
  );

  // The list rows carry no version, and a save only applies at the version it was based on.
  async function currentVersion(id: string) {
    const head = getBuildHead({ id });
    await head.refresh();
    return (await head).version;
  }

  async function renameFromSettings(name: string) {
    if (!settingsId) return;
    await updateBuild({ id: settingsId, baseVersion: await currentVersion(settingsId), name });
    await loadAll(true);
  }

  async function changeBrandFromSettings(brand: BrandId) {
    if (!settingsId) return;
    await updateBuild({ id: settingsId, baseVersion: await currentVersion(settingsId), brand });
    await loadAll(true);
  }

  // Archived or deleted from the sheet: close it and show the list as it is now.
  async function leaveSettings() {
    isSettingsOpen = false;
    settingsId = null;
    await loadAll(true);
  }

  async function handleAction(action: BuildAction, build: Build) {
    const row = byId.get(build.id);
    if (!row) return;

    switch (action) {
      case "edit":
        await openBuildAction(appState, row);
        break;

      case "view":
        // Opens the editor without the lock, so nothing can be changed.
        await openBuildAction(appState, row, { viewOnly: true });
        break;

      case "duplicate": {
        const result = await duplicateBuildAction(row.id);
        if (result.ok) await loadAll(true);
        else notify("Couldn't duplicate this build. Try again.");
        break;
      }

      case "share":
        shareRow = row;
        isShareOpen = true;
        break;

      case "archive":
      case "restore": {
        const result = action === "archive" ? await archiveBuildAction(row.id) : await restoreBuildAction(row.id);
        if (result.ok) await loadAll(true);
        else {
          notify(
            failureMessage(result.error, row, `Couldn't ${action} this build. Try again.`),
          );
        }
        break;
      }

      // "delete" is only a request: ask first.
      case "delete":
        pendingDelete = row;
        deleteError = "";
        isDeleteOpen = true;
        break;

      case "settings":
        settingsId = row.id;
        isSettingsOpen = true;
        break;

      case "save-as-template":
        await openSaveAsTemplate(row);
        break;
    }
  }

  async function openSaveAsTemplate(row: BuildListItem) {
    if (!appState.can("manageTemplates")) return;
    try {
      const request = getBuild({ id: row.id });
      // Remote queries are cached by their arguments, so a build edited since it was last read needs a refresh.
      await request.refresh();
      const full = await request;
      templateSource = {
        name: full.name,
        brand: full.brand,
        buildType: full.build_type,
        content: full.content as RootNode,
        thumbnailUrl: full.thumbnail_url ?? null,
      };
      isTemplateOpen = true;
    } catch (error) {
      console.error("Failed to load the build for a template:", error);
      notify("Couldn't open this build. Try again.");
    }
  }

  async function confirmDelete() {
    const row = pendingDelete;
    if (!row || isDeleting) return;
    isDeleting = true;
    const result = await deleteBuildAction(row.id);
    isDeleting = false;

    if (result.ok) {
      isDeleteOpen = false;
      // The build moves to Archived > Recently deleted.
      await loadAll(true);
    } else {
      const message = failureMessage(result.error, row, "Couldn't delete this build. Try again.");
      // A 404 means the list was out of date (already deleted): show the real state and close. Anything else stays
      // in the dialog, with the reason, so nobody has to look for a message somewhere else on the page.
      if ((result.error as { status?: number })?.status === 404) {
        isDeleteOpen = false;
        notify(message);
        await loadAll(true);
      } else {
        deleteError = message;
      }
    }
  }

  onMount(() => loadAll(false, true));
</script>

<svelte:head>
  <title>Builds - Page Builder</title>
</svelte:head>

<!-- The app layout is a grid. This fills everything right of the navigation rail and scrolls on its own,
     so a long list stays below the top bar instead of growing the grid under it. -->
<!-- The banner sits outside the scrolling list, so it stays in view while the list scrolls. The list is positioned too
     and comes later in the page, so without its own stacking layer here the list would paint over the banner. -->
<div class="app-builds-page__frame">
  <div class="app-builds-page__banner">
    <Banner
      placement="floating-top"
      open={message !== null}
      closable
      onclose={() => (message = null)}
      style="--wcag-ui-banner-float-spacing: 0px; border-radius: 0;"
    >
      {message}
    </Banner>
  </div>
<main class="app-builds-page">
  <!-- Always rendered: the header, tabs and filters don't depend on the data, so they show at once and
       the list shows placeholders until the builds arrive. -->
  <BuildManager
    {builds}
    {currentUser}
    {resume}
    loading={loadState === "loading"}
    failed={loadState === "error"}
    onretry={() => loadAll()}
    bind:filters
    bind:sort
    bind:viewMode
    onaction={handleAction}
    onnewbuild={() => (isNewBuildOpen = true)}
    canCreate={canEdit}
    {scopes}
    onfromtemplate={() => (filters = { ...filters, scope: "templates" })}
  />
</main>
</div>

<!-- Always mounted. A sheet that mounts already open has nothing to slide from, so the first open would pop in. -->
<BuildSettingsSheet
  bind:open={isSettingsOpen}
  buildId={settingsRow?.id ?? null}
  name={settingsRow?.name ?? ""}
  brand={settingsRow?.brand ?? "spencers"}
  readonly={settingsReadonly}
  deleteBlockedReason={settingsRow && !canDeleteRow(settingsRow) ? deleteBlockedReason(settingsRow) : undefined}
  onrename={renameFromSettings}
  onbrandchange={changeBrandFromSettings}
  onleave={leaveSettings}
/>

<NewBuildDialog bind:open={isNewBuildOpen} oncreated={() => loadAll(true)} />

<SaveAsTemplateDialog
  bind:open={isTemplateOpen}
  source={templateSource}
  onsaved={(name) => notify(`Saved “${name}” as a template.`)}
/>

<ShareBuildDialog bind:open={isShareOpen} buildId={shareRow?.id ?? null} buildName={shareRow?.name ?? ""} />

<!-- Someone who can't delete this build is told why, in place of the question. -->
<Dialog
  title={pendingDelete && !canDeleteRow(pendingDelete) ? "You can't delete this build" : "Delete this build?"}
  bind:open={isDeleteOpen}
  closeOnEsc={!isDeleting}
  closeOnOutsideClick={!isDeleting}
  hasCloseButton={!isDeleting}
>
  {#if pendingDelete && !canDeleteRow(pendingDelete)}
    <p>{deleteBlockedReason(pendingDelete)} You can archive it instead, or ask them.</p>
  {:else}
    <p>
      “{pendingDelete?.name}” moves to Archived, under Recently deleted. You can restore it for 30 days, then it is gone for good.
    </p>
    {#if deleteError}
      <p class="app-builds-page__dialog-error" role="alert">{deleteError}</p>
    {/if}
  {/if}
  {#snippet footer()}
    <div class="app-builds-page__dialog-actions">
      {#if pendingDelete && !canDeleteRow(pendingDelete)}
        <Button onclick={() => (isDeleteOpen = false)}>OK</Button>
      {:else}
        <Button variant="ghost" onclick={() => (isDeleteOpen = false)} disabled={isDeleting}>Cancel</Button>
        <Button color="danger" loading={isDeleting} onclick={confirmDelete}>Delete</Button>
      {/if}
    </div>
  {/snippet}
</Dialog>

<style>
  /* ── Base ── */
  .app-builds-page__frame {
    position: relative;
    grid-column: 2 / -1;
    grid-row: 2;
    min-width: 0;
    min-height: 0;
    background-color: #fff;
  }

  .app-builds-page__banner {
    position: absolute;
    inset-block-start: 0;
    inset-inline: 0;
    z-index: 2;
  }

  .app-builds-page {
    /* Makes this the containing block for anything positioned absolutely inside it, such as the
       visually hidden labels. Without it they are placed against the page instead, outside this
       scroll area, and the document itself grows a scrollbar. */
    position: relative;
    box-sizing: border-box;
    height: 100%;
    background-color: #fff;
    padding: 1.5rem;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
    padding-block-end: 2rem;
  }

  /* ── Elements ── */
  .app-builds-page__dialog-error {
    margin-block: .75rem 0;
    color: #b22327;
    font-weight: 500;
  }

  .app-builds-page__dialog-actions {
    display: flex;
    gap: .75rem;
    width: fit-content;
    margin-inline-start: auto;
  }
</style>
