<script lang="ts">
  import type { LayoutProps } from "./$types";
  import type { RootNode } from "#lib/components/types.js";

  import { untrack } from "svelte";
  import { beforeNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import AppHeader from "#lib/components/app/AppHeader.svelte";
  import AccountMenu, { type HelpAction } from "#lib/components/app/AccountMenu.svelte";
  import BuildMenu, { type BuildMenuAction } from "#lib/components/app/BuildMenu.svelte";
  import LockStatus from "#lib/components/app/LockStatus.svelte";
  import NotificationsMenu from "#lib/components/app/NotificationsMenu.svelte";
  import SaveStatus, { type SaveState } from "#lib/components/app/SaveStatus.svelte";
  import StatusMenu from "#lib/components/app/StatusMenu.svelte";
  import BuildSettingsSheet from "#lib/components/app/BuildSettingsSheet.svelte";
  import VersionHistorySheet, { type RestoredVersion } from "#lib/components/app/VersionHistorySheet.svelte";
  import NavigationRail from "#lib/components/wcag-ui/NavigationRail.svelte";
  import NavigationRailItem from "#lib/components/wcag-ui/NavigationRailItem.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import AppIconset from "#lib/components/app/AppIconset.svelte";
  import SegmentedControl from "#lib/components/wcag-ui/SegmentedControl.svelte";
  import SegmentedButton from "#lib/components/wcag-ui/SegmentedButton.svelte";
  import MenuItem from "#lib/components/wcag-ui/MenuItem.svelte";
  import Dialog from "#lib/components/wcag-ui/Dialog.svelte";
  import InlineEditSplitButton from "#lib/components/app/InlineEditSplitButton.svelte";
  import Tooltip from "#lib/components/wcag-ui/Tooltip.svelte";
  import { setAppState } from "#lib/components/app/app-state.svelte.ts";
  import { setSectionActions } from "#lib/components/app/section-actions.ts";
  import SaveToLibraryDialog from "#lib/components/app/library/SaveToLibraryDialog.svelte";
  import SaveAsTemplateDialog, { type TemplateSource } from "#lib/components/app/library/SaveAsTemplateDialog.svelte";
  import { EDIT_RESETS_STATUS, type BrandId, type BuildStatus } from "#lib/types/builds.types.ts";
  import type { AppNotification } from "#lib/types/notifications.types.ts";
  import type { AccessRequest } from "#lib/types/roles.types.ts";

  import { copyToClipboard } from "#lib/utils/clipboard.ts";
  import { logCopy } from "#lib/api/account.remote.js";
  import { getSettings } from "#lib/api/settings.remote.js";
  import { getPendingCount, watchAccessRequests } from "#lib/api/users.remote.js";
  import { checkLinks } from "#lib/api/link-check.remote.js";
  import { MAX_LINKS } from "#lib/schema/link-check.js";
  import CopyCheckDialog, { type CopyCheckReport } from "#lib/components/app/CopyCheckDialog.svelte";
  import { inspectHtml } from "#lib/utils/copy-check.ts";
  import { screenshot } from "#lib/utils/screenshot/index.ts";
  import { attempt } from "#lib/utils/attempt.ts";
import { reportClient, reportClientMessage, reasonOf } from "#lib/utils/report-client.ts";
  import { getInitials } from "#lib/utils/getInitials.ts";
  import { generateBuildName } from "#lib/utils/buildName.ts";
  import { downloadHTML } from "#lib/utils/fileUtils.ts";
  import { BREAKPOINTS } from "#lib/constants/breakpoints.ts";

  import { signout, getUser } from "#lib/api/auth.remote.ts";
  import { createBuild, updateBuild, uploadThumbnail, setBuildThumbnail, setBuildStatus, reportThumbnailFailure } from "#lib/api/builds.remote.ts";
  import { duplicateBuildAction, openBuildAction } from "#lib/api/builds.actions.ts";
  import { refreshLock, releaseLock } from "#lib/api/build-locks.remote.ts";
  import { createSavedSection, getSavedSection, updateSavedSection } from "#lib/api/saved-sections.remote.ts";
  import { createTemplate, getTemplates, updateTemplate } from "#lib/api/templates.remote.ts";
  import LibraryConflictDialog from "#lib/components/app/library/LibraryConflictDialog.svelte";
  import { toSectionType } from "#lib/utils/section-type.ts";
  import { createHandoff } from "#lib/components/app/handoff.svelte.ts";
  import HandoffRequests from "#lib/components/app/HandoffRequests.svelte";
  import TakeOverDialog from "#lib/components/app/TakeOverDialog.svelte";
  import BuildLostDialog from "#lib/components/app/BuildLostDialog.svelte";
  import ShareBuildDialog from "#lib/components/app/ShareBuildDialog.svelte";

  let { children }: LayoutProps = $props();

  const appState = setAppState();

  // Asking to edit a build someone else is editing, answering such a request, and an admin taking one over.
  // The functions it calls are hoisted, so they can be written further down.
  const handoff = createHandoff(appState, {
    flushSave: flushSaveForHandoff,
    openAsEditor: openAsEditorForHandoff,
    notify: (message) => notify(message)
  });

  // How long after the last change an auto-save waits.
  const AUTOSAVE_DELAY_MS = 3000;

  let isSaving = $state(false);
  let showExitModal = $state(false);
  // True from the moment someone chooses to leave until the build has closed, so the buttons can show it is working.
  let exiting = $state(false);
  let settingsOpen = $state(false);
  let shareOpen = $state(false);
  let historyOpen = $state(false);
  // Save to library: a plain copy of the section, taken when the menu item is chosen.
  let saveSectionOpen = $state(false);
  let sectionToSave = $state.raw<Record<string, unknown> | null>(null);
  // Save as template: the page as it is now, including changes not saved yet.
  let saveTemplateOpen = $state(false);
  let templateSource = $state.raw<TemplateSource | null>(null);

  // Called here, before the first await below: setContext only works while the component is starting up.
  setSectionActions({
    saveToLibrary(path) {
      const node = appState.getNodeAtPath(path);
      if (node?.type !== "component") return;
      sectionToSave = $state.snapshot(node) as Record<string, unknown>;
      saveSectionOpen = true;
    },
  });

  let cachedHTML = $state<string | null>(null);
  let cachedTreeHash = $state<string | null>(null);
  let isRenaming = $state(false);
  let autoSave = $state(true);
  let notice = $state<string | null>(null);
  let noticeTimer: ReturnType<typeof setTimeout>;
  // The thumbnail is a screenshot plus an upload, so it is taken when someone leaves the build, changes its status
  // to In Review or Approved, or saves by hand, and never on an auto-save. `thumbnailStale` is set by every save;
  // `thumbnailKey` is the page as it looked in the last screenshot, so changes that were undone don't take another.
  let thumbnailStale = false;
  // The build and the page as they looked in the last screenshot. Per build: a copy that matches another build's
  // last screenshot still needs one of its own.
  let thumbnailKey: { buildId: string; page: string } | null = null;
  let thumbnailInFlight: Promise<void> = Promise.resolve();
  // Auto-save takes no picture, so one is taken when editing has gone quiet. See scheduleThumbnail.
  let thumbnailTimer: ReturnType<typeof setTimeout> | undefined;
  // The page the person is on their way to, while the picture is taken first. See beforeNavigate below.
  let leavingForPicture = false;

  // Leaving the editor through the side rail (Builds, Library...) keeps the build open, so Exit never runs and the
  // picture would stay as it was, however much was auto-saved. Take it first, then carry on to where they were going.
  // Called here, before the first await below, because beforeNavigate only works while the component is starting up.
  beforeNavigate((navigation) => {
    const to = navigation.to;
    if (navigation.willUnload || !to || leavingForPicture || exiting) return;
    // Only when leaving the editor page for another page
    if (!page.url.pathname.startsWith("/editor") || to.url.pathname.startsWith("/editor")) return;
    const id = appState.currentBuildId;
    if (!id || !thumbnailStale || appState.isReadOnly || appState.isViewOnly) return;

    navigation.cancel();
    leavingForPicture = true;
    const destination = to.url;
    void flushThumbnail().finally(() => {
      leavingForPicture = false;
      // goto, not navigation.to: the cancelled one is over
      void goto(destination);
    });
  });

  $effect(() => () => clearTimeout(thumbnailTimer));
  let undoRef = $state<HTMLButtonElement | null>(null);
  let redoRef = $state<HTMLButtonElement | null>(null);
  let inspectRef = $state<HTMLButtonElement | null>(null);
  let desktopButtonRef = $state<HTMLLabelElement>();
  let tabletButtonRef = $state<HTMLLabelElement>();
  let mobileButtonRef = $state<HTMLLabelElement>();

  // There is no notifications table yet. For admins, each person waiting for access is a notification, built from the
  // live list of requests (below), so it comes and goes as requests are made and answered. "Read" lasts until the
  // page is reloaded.
  let readNotificationIds = $state<string[]>([]);
  const notifications = $derived<AppNotification[]>(
    appState.accessRequests.map((request) => ({
      id: `access:${request.id}`,
      kind: "approval",
      actor: request.name || request.email,
      text: "is waiting for access",
      createdAt: request.createdAt,
      read: readNotificationIds.includes(`access:${request.id}`),
      actions: [{ id: "review", label: "Review request", primary: true }],
    })),
  );

  const userQuery = await getUser();
  appState.setUser(userQuery);
  // Preferences. A failed load leaves the built-in defaults in place instead of stopping the app.
  const settingsQuery = await getSettings().catch(() => null);
  if (settingsQuery) appState.setPreferences(settingsQuery.preferences);
  // Admins see how many people are waiting for access. Not worth stopping the app if it fails.
  if (appState.can("manageUsers")) {
    const waiting = await getPendingCount().catch(() => 0);
    appState.setPendingRequests(waiting);
  }
  // Admins also get the requests themselves, live: a new one lights the Users item and the bell, an answered one clears.
  $effect(() => {
    if (!appState.can("manageUsers")) return;

    const iterator = (watchAccessRequests() as unknown as AsyncIterable<AccessRequest[]>)[Symbol.asyncIterator]();
    let closed = false;

    (async () => {
      try {
        while (!closed) {
          const next = await iterator.next();
          if (next.done || closed) break;
          appState.setAccessRequests(next.value);
        }
      } catch (error) {
        if (!closed) {
          console.error("Live access requests stopped:", error);
          reportClientMessage("Live access requests stopped", "live.access-requests", { reason: reasonOf(error) });
        }
      }
    })();

    return () => {
      closed = true;
      void iterator.return?.();
    };
  });

  // From the app state, so renaming yourself on My account updates the menu without a reload.
  const userName = $derived(appState.user?.name ?? userQuery.name ?? "");
  const userInitials = $derived(getInitials(userName));

  // Auto-save starts from the saved preference, and again whenever the preference itself changes on My account.
  // The Build menu's Auto-save item changes only this session, so it is not written back.
  const autoSavePreference = $derived(appState.preferences?.autoSave);
  $effect(() => {
    if (autoSavePreference !== undefined) autoSave = autoSavePreference;
  });

  // A build opens at the saved preview size. Only the first load sets it, so changing the preference on My account
  // doesn't resize a build someone is looking at.
  let previewDefaultApplied = false;
  $effect(() => {
    const size = appState.preferences?.defaultPreviewSize;
    if (!size || previewDefaultApplied) return;
    previewDefaultApplied = true;
    untrack(() => (appState.previewMode = size));
  });

  function createStatusManager<T extends string>(initial: T) {
    let status = $state(initial);
    let timer: ReturnType<typeof setTimeout>;

    function set(value: T, duration?: number) {
      status = value;
      clearTimeout(timer);
      if (duration) {
        timer = setTimeout(() => (status = initial), duration);
      }
    }

    return {
      get status() { return status; },
      set,
    };
  }

  const copy = createStatusManager<"idle" | "copying" | "copied" | "error">("idle");
  const save = createStatusManager<"idle" | "saved" | "error" | "conflict">("idle");

  // What Copy code is doing while it works. Building the HTML and trying the links are the slow parts.
  type CopyPhase = "generating" | "checking" | "copying";
  const COPY_PHASE_TEXT: Record<CopyPhase, string> = {
    generating: "Generating code...",
    checking: "Checking links...",
    copying: "Copying...",
  };
  let copyPhase = $state<CopyPhase>("generating");

  const copyButtonText = $derived(
    copy.status === "copying" ? COPY_PHASE_TEXT[copyPhase] :
    copy.status === "copied"  ? "Copied!"    :
    copy.status === "error"   ? "Failed"     :
    "Copy code"
  );

  const disabledModes = $derived({
    desktop: appState.previewPaneWidth < BREAKPOINTS.desktop,
    tablet: appState.previewPaneWidth < BREAKPOINTS.tablet,
    mobile: false,
  });

  const activeRoute = $derived.by(() => {
    const path = page.url.pathname;
    if (path.startsWith("/builds")) return "builds";
    if (path.startsWith("/library")) return "library";
    if (path.startsWith("/account")) return "account";
    if (path.startsWith("/users")) return "users";
    if (path.startsWith("/editor")) return "editor";
    return "editor";
  });

  const isEditor = $derived(activeRoute === "editor");

  // A build you hold is open. The marker after the Editor label says so (a ring), and a filled dot says it has
  // changes that aren't saved yet. It shows on every page, the editor included, since unsaved changes matter there too.
  // Viewing someone else's build holds nothing, so it gets no marker.
  const buildOpen = $derived(!appState.isViewOnly && (appState.hasDocument || appState.isDirty));
  const openBuildText = $derived(
    `editing ${appState.buildName ?? "a build"}${appState.isDirty ? ", unsaved changes" : ""}`,
  );

  const saveState = $derived<SaveState>(
    isSaving ? "saving"
    : save.status === "conflict" ? "conflict"
    : save.status === "error" ? "error"
    : appState.isDirty ? "unsaved"
    : "saved"
  );

  function notify(message: string) {
    notice = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice = null), 4000);
  }

  function errorMessage(error: unknown, fallback: string): string {
    const body = (error as { body?: { message?: string } })?.body;
    return body?.message ?? fallback;
  }

  function hashTree(tree: RootNode): string {
    return JSON.stringify(tree);
  }

  async function generateHTML(): Promise<string | null> {
    const currentHash = `${appState.brand}:${hashTree(appState.pageTree)}`;

    if (cachedHTML && cachedTreeHash === currentHash) {
      return cachedHTML;
    }

    const formData = new FormData();
    formData.append("props", JSON.stringify({ pageTree: appState.pageTree }));
    formData.append("brand", appState.brand);

    const [fetchError, response] = await attempt(
      fetch("/api/generate-html", { method: "POST", body: formData })
    );

    // A bad status came from the server, which reports its own errors. A failed request is the browser's to report.
    if (fetchError) reportClient(fetchError, "copy.generate");
    if (fetchError || !response.ok) return null;

    const [parseError, res] = await attempt(response.json());

    if (parseError) reportClient(parseError, "copy.generate.parse");
    if (parseError || !res.success || !res.html) return null;

    cachedHTML = res.html;
    cachedTreeHash = currentHash;
    return cachedHTML;
  }

  // The issues found before a copy, shown in a dialog. The HTML waits here while the person decides.
  let copyCheckOpen = $state(false);
  let copyCheckReport = $state.raw<CopyCheckReport | null>(null);
  let copyCheckHtml: string | null = null;

  const LINK_CHECK_WAIT_MS = 8000;

  /** Image and link problems in the HTML. Trying the links can fail or be slow, and then only the rest is reported. */
  async function checkBeforeCopy(html: string): Promise<CopyCheckReport> {
    const found = inspectHtml(html);
    const links: CopyCheckReport["links"] = [...found.emptyLinks];
    let linksChecked = true;

    if (found.hrefs.length > 0) {
      copyPhase = "checking";
      const [error, results] = await attempt(
        Promise.race([
          checkLinks({ brand: appState.brand, hrefs: found.hrefs.slice(0, MAX_LINKS) }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), LINK_CHECK_WAIT_MS)),
        ])
      );
      if (error || !results) {
        linksChecked = false;
      } else {
        for (const result of results) {
          if (result.status === "ok" || result.status === "unknown") continue;
          links.push({ href: result.href, text: found.textFor[result.href] ?? result.href, problem: result.status });
        }
      }
    }

    return { images: found.images, links, linksChecked };
  }

  async function copyToClipboardAndLog(html: string) {
    copyPhase = "copying";
    const [copyError, copySuccess] = await attempt(copyToClipboard(html));
    if (copyError || !copySuccess) { copy.set("error", 3000); return; }

    copy.set("copied", 2000);
    // Shown on My account > Recent activity. A build that was never saved has no id yet, and a failed log is ignored.
    const copiedId = appState.currentBuildId;
    if (copiedId) logCopy({ id: copiedId }).catch(() => {});
  }

  async function handleCopyHTML() {
    if (copy.status === "copying" || copy.status === "error") return;
    copyPhase = "generating";
    copy.set("copying");

    const html = await generateHTML();
    if (!html) { copy.set("error", 3000); return; }

    // On by default, and the person can turn it off in Preferences.
    if (appState.preferences?.checkBeforeCopy ?? true) {
      const report = await checkBeforeCopy(html);
      if (report.images.length + report.links.length > 0) {
        copyCheckHtml = html;
        copyCheckReport = report;
        copyCheckOpen = true;
        copy.set("idle");
        return;
      }
    }

    await copyToClipboardAndLog(html);
  }

  // "Copy anyway": a fresh click, so the browser allows the clipboard write.
  async function copyAfterCheck() {
    const html = copyCheckHtml;
    copyCheckHtml = null;
    if (!html) return;
    copy.set("copying");
    await copyToClipboardAndLog(html);
  }

  async function handleDownloadHTML() {
    const html = await generateHTML();
    if (!html) { notify("Couldn't generate the HTML."); return; }
    downloadHTML(html, `${appState.buildName ?? "homepage"}.html`);
  }

  // ── Saved sections and templates ──
  // Opened from the Library to change the original. Saved by hand (no auto-save, so a half-finished edit never
  // reaches everyone on the brand), with the revision it was opened at, so a save over someone else's is refused.
  let conflictOpen = $state(false);
  let conflictBusy = $state<"copy" | "reload" | null>(null);

  async function saveLibraryItem() {
    if (isSaving || !appState.isDirty || appState.isReadOnly) return;

    const problem = appState.libraryProblem;
    if (problem) { notify(problem); return; }

    const payload = appState.getLibrarySavePayload();
    if (!payload) return;
    const { item, content } = payload;

    isSaving = true;
    save.set("idle");
    try {
      const saved = item.kind === "section"
        ? await updateSavedSection({ id: item.id, baseRevision: item.revision, content: content as Record<string, unknown> })
        : await updateTemplate({ id: item.id, baseRevision: item.revision, content: content as RootNode });
      appState.onLibrarySaved(saved.revision);
      save.set("saved", 2500);
    } catch (error) {
      console.error("Failed to save the library item", error);
      reportClient(error, "save.library-item", { kind: item.kind, id: item.id, revision: item.revision });
      const status = (error as { status?: number })?.status;
      if (status === 409) {
        save.set("conflict");
        conflictOpen = true;
      } else {
        save.set("error");
        notify(errorMessage(error, "Couldn't save. Try again."));
      }
    } finally {
      isSaving = false;
    }
  }

  // Keeps what is in the editor as a new private section, or a new template, and carries on editing that one.
  async function saveLibraryItemAsNew() {
    const item = appState.libraryItem;
    const problem = appState.libraryProblem;
    if (!item || conflictBusy) return;
    if (problem) { notify(problem); return; }

    const payload = appState.getLibrarySavePayload();
    if (!payload) return;

    conflictBusy = "copy";
    try {
      const name = `${appState.buildName ?? "Untitled"} (Copy)`.slice(0, item.kind === "section" ? 120 : 255);
      let created: { id: string; name: string };
      if (item.kind === "section") {
        const node = payload.content as { name: string };
        created = await createSavedSection({
          name,
          sectionType: toSectionType(node.name),
          brand: appState.brand,
          visibility: "private",
          content: node as Record<string, unknown>,
        });
      } else {
        created = await createTemplate({
          name,
          buildType: appState.buildType,
          brand: appState.brand,
          content: payload.content as RootNode,
        });
      }
      appState.onLibrarySaved(1, created.name, created.id);
      save.set("saved", 2500);
      conflictOpen = false;
      notify(`Saved as “${created.name}”.${item.kind === "section" ? " It is private until you share it." : ""}`);
    } catch (error) {
      console.error("Failed to save as new", error);
      reportClient(error, "save.library-as-new", { kind: item.kind });
      notify(errorMessage(error, "Couldn't save a copy. Try again."));
    } finally {
      conflictBusy = null;
    }
  }

  // Opens what is in the Library now, in place of the editor's changes.
  async function reloadLibraryItem() {
    const item = appState.libraryItem;
    if (!item || conflictBusy) return;

    conflictBusy = "reload";
    try {
      if (item.kind === "section") {
        // Cached by its arguments, so ask for a fresh copy
        const request = getSavedSection({ id: item.id });
        await request.refresh();
        const latest = await request;
        appState.openLibraryItem({ kind: "section", id: item.id, revision: latest.revision }, latest.content, {
          name: latest.name,
          brand: latest.brand,
        });
      } else {
        const request = getTemplates({});
        await request.refresh();
        const latest = (await request).find((template) => template.id === item.id);
        if (!latest) { notify("This template was deleted, so there is nothing to open."); return; }
        appState.openLibraryItem({ kind: "template", id: item.id, revision: latest.revision }, latest.content, {
          name: latest.name,
          brand: latest.brand,
          buildType: latest.build_type,
        });
      }
      save.set("idle");
      conflictOpen = false;
    } catch (error) {
      console.error("Failed to reload the library item", error);
      reportClient(error, "library.reload", { kind: item.kind, id: item.id });
      notify(errorMessage(error, "Couldn't open the latest version. Try again."));
    } finally {
      conflictBusy = null;
    }
  }

  async function saveBuild({ auto = false } = {}) {
    if (appState.libraryItem) return saveLibraryItem();
    // A viewer never saves: nothing can change, and the lock is someone else's.
    if (isSaving || !appState.isDirty || appState.isReadOnly) return;

    isSaving = true;
    save.set("idle");

    const { content, isNew, id, buildType } = appState.getSavePayload();
    const name = appState.buildName ?? generateBuildName("Homepage", { withDate: appState.preferences?.datePrefixBuildNames ?? true });

    try {
      let savedId: string;
      if (!isNew && id) {
        const saved = await updateBuild({ id, baseVersion: appState.currentVersion, content, name, source: auto ? "auto" : "manual" });
        appState.onSaveSuccess(id, name, saved.version);
        // Editing a build that was In Review, Approved or Ready sends it back to Draft (the server does it).
        const status = (saved as { status?: BuildStatus }).status;
        if (status && status !== appState.buildStatus) {
          appState.setBuildStatus(status);
          notify("The build was edited, so it moved back to Draft.");
        }
        savedId = id;
      } else {
        const newBuild = await createBuild({ name, buildType, brand: appState.brand, content });
        appState.onSaveSuccess(newBuild.id, name, newBuild.version);
        savedId = newBuild.id;
      }

      thumbnailStale = true;
      // Auto-save takes none right away: it runs while someone is still typing. A new build gets its first one at once
      // so it isn't a placeholder in the list.
      if (!auto || isNew) takeThumbnail(savedId);
      else scheduleThumbnail(savedId);

      save.set("saved", 2500);
    } catch (error) {
      console.error("Failed to save build", error);
      // Ids and versions only, never the content. A 409 or 423 has a status and is skipped: those are expected.
      reportClient(error, "save.build", { buildId: id, isNew, auto, baseVersion: appState.currentVersion });
      const status = (error as { status?: number })?.status;
      save.set(status === 409 || status === 423 ? "conflict" : "error");
    } finally {
      isSaving = false;
    }
  }

  function takeThumbnail(buildId: string) {
    thumbnailStale = false;
    const page = JSON.stringify($state.snapshot(appState.pageTree));
    // Same build and page as the last screenshot (changes made and then undone): nothing new to show.
    if (thumbnailKey?.buildId === buildId && thumbnailKey.page === page) return;
    thumbnailKey = { buildId, page };
    thumbnailInFlight = captureAndUploadThumbnail(buildId);
  }

  /**
   * A picture once editing has gone quiet: the timer starts again at every auto-save, so someone typing is not
   * interrupted, and it runs only while the same build is still open on the editor page.
   */
  function scheduleThumbnail(buildId: string) {
    clearTimeout(thumbnailTimer);
    thumbnailTimer = setTimeout(() => {
      if (thumbnailStale && appState.currentBuildId === buildId && isEditor && !appState.isDirty) takeThumbnail(buildId);
    }, THUMBNAIL_IDLE_MS);
  }

  /** Takes a screenshot if the build was saved since the last one, and waits for any running. Call before leaving a build. */
  async function flushThumbnail() {
    const id = appState.currentBuildId;
    if (thumbnailStale && id) takeThumbnail(id);
    await thumbnailInFlight;
  }

  // How long editing has to be quiet after an auto-save before a picture is taken.
  const THUMBNAIL_IDLE_MS = 15_000;

  // How big a build's picture is. Lists show it at 280 x 160, so this is twice that and a little taller.
  const PICTURE_WIDTH = 640;
  const PICTURE_MAX_HEIGHT = 400;

  /**
   * A picture of the top of the preview pane as a data URL, or null when there is no preview to take.
   *
   * It is shrunk and cut to the top of the page, then saved as a JPEG. The whole page as a PNG is several megabytes
   * for a finished page, and the server turns away anything over 1.5 MB, so a build that was complete (a copy, say)
   * kept its old picture for ever while a nearly empty new one went through.
   */
  async function capturePreviewImage(): Promise<string | null> {
    const element = document.getElementById("preview-pane");
    if (!element) return null;

    const { canvas: source } = await screenshot(element);
    const scale = Math.min(1, PICTURE_WIDTH / source.width);
    const width = Math.max(1, Math.round(source.width * scale));
    const height = Math.max(1, Math.min(PICTURE_MAX_HEIGHT, Math.round(source.height * scale)));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    // JPEG has no transparency, so the page's white goes down first
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, source.width, Math.round(height / scale), 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  async function captureAndUploadThumbnail(buildId: string) {
    // Where it got to, so a failure says which part: the screenshot, the upload, or saving the address.
    let stage: "screenshot" | "upload" | "save" = "screenshot";
    try {
      const base64 = await capturePreviewImage();
      if (!base64) return;

      stage = "upload";
      const { url } = await uploadThumbnail({ base64, buildId, folder: "builds" });
      stage = "save";
      await setBuildThumbnail({ id: buildId, thumbnailUrl: url });
    } catch (error) {
      const detail = describeFailure(error);
      console.error(`Failed to capture thumbnail (${stage})`, error);
      notify(`Your changes are saved, but the picture in Builds couldn't be updated (${stage}: ${detail}).`);
      // Into the server log too, with who it was
      void reportThumbnailFailure({ buildId, stage, message: detail }).catch(() => {});
    }
  }

  /** A short reason for a failure: the HTTP status and message of a failed request, or the error's own message. */
  function describeFailure(error: unknown): string {
    // The screenshot loads its drawing into an <img>, and a failed load throws the bare error event, which has no
    // message. Say which kind of address the image had, since a blocked one (a data: address) is a different cause.
    if (typeof Event !== "undefined" && error instanceof Event) {
      const src = (error.target as HTMLImageElement | null)?.currentSrc || (error.target as HTMLImageElement | null)?.src || "";
      const kind = src.startsWith("data:") ? "a data: image" : src.startsWith("blob:") ? "a blob: image" : src ? `an image (${src.slice(0, 120)})` : "an image";
      return `${kind} would not load (${error.type})`;
    }
    const failure = error as { status?: number; body?: { message?: string }; message?: string; name?: string };
    const message = failure?.body?.message ?? failure?.message ?? String(error);
    return `${failure?.status ? `${failure.status} ` : ""}${failure?.name && failure.name !== "Error" ? `${failure.name}: ` : ""}${message}`.slice(0, 280);
  }

  // A template has no id until it is saved, so its picture is stored under a new one.
  async function captureTemplateThumbnail(): Promise<string | null> {
    const base64 = await capturePreviewImage();
    if (!base64) return null;

    const { url } = await uploadThumbnail({ base64, buildId: crypto.randomUUID(), folder: "templates" });
    return url;
  }

  // ---- Saving to the library ----

  function openSaveAsTemplate() {
    if (!appState.can("manageTemplates")) return;
    templateSource = {
      name: appState.buildName ?? "",
      brand: appState.brand,
      buildType: appState.buildType,
      content: $state.snapshot(appState.pageTree) as RootNode,
      // The page may have changed since the last screenshot, so the template gets its own.
      thumbnailUrl: null,
    };
    saveTemplateOpen = true;
  }

  async function handleRename(name: string) {
    if (!appState.currentBuildId || !name.trim()) return;

    const saved = await updateBuild({
      id: appState.currentBuildId,
      baseVersion: appState.currentVersion,
      name
    });

    appState.setVersion(saved.version);
    appState.renameBuild(name);
  }

  async function handleBrandChange(brand: BrandId) {
    const id = appState.currentBuildId;
    if (!id) return;

    const saved = await updateBuild({ id, baseVersion: appState.currentVersion, brand });
    appState.setVersion(saved.version);
    appState.setBrand(brand);
  }

  // Closes the build and goes back to the page it was opened from (the Builds list with its filters, or the
  // Library), or to the Builds list. The editor with no build is only an empty screen. The page changes first,
  // so the editor doesn't flash its empty state.
  async function leaveEditor() {
    const target = appState.takeReturnTo() ?? "/builds";
    await goto(target);
    appState.clearBuild();
  }

  // The build was archived or deleted from its settings, so close it the way Exit editing does.
  async function handleLeftBuild() {
    settingsOpen = false;
    const id = appState.currentBuildId;
    if (id && !appState.isViewOnly) await attempt(releaseLock({ id }));
    await leaveEditor();
  }

  function openHistory() {
    settingsOpen = false;
    historyOpen = true;
  }

  // A version was restored on the server. Show it, as if the build had just been opened.
  function handleRestored(restored: RestoredVersion) {
    const id = appState.currentBuildId;
    if (!id) return;
    appState.loadBuild(restored.content, id, appState.buildName ?? undefined, appState.buildType, restored.version, appState.brand, restored.status as BuildStatus);
    if (restored.status !== appState.buildStatus) appState.setBuildStatus(restored.status as BuildStatus);
    thumbnailStale = true;
    takeThumbnail(id);
  }

  async function handleStatusChange(status: BuildStatus) {
    const id = appState.currentBuildId;
    if (!id) return;

    // A status change is a save of its own, so it needs the version the last save left.
    if (appState.isDirty) await saveBuild();
    if (appState.isDirty) { notify("Save your changes before changing the status."); return; }

    try {
      const result = await setBuildStatus({ id, baseVersion: appState.currentVersion, status });
      appState.setVersion(result.version);
      appState.setBuildStatus(result.status as BuildStatus);
      notify(`Status changed to ${status}.`);
      // What goes to review or gets approved is what the list should show
      if (status === "In Review" || status === "Approved") takeThumbnail(id);
    } catch (error) {
      console.error("Failed to change status", error);
      reportClient(error, "save.status", { buildId: id, status });
      notify(errorMessage(error, "Couldn't change the status."));
    }
  }

  async function handleExit() {
    if (exiting) return;

    // A viewer holds no lock and has nothing to save, so leaving is just closing the build.
    if (appState.isViewOnly) {
      await leaveEditor();
      return;
    }

    if (appState.isDirty) {
      showExitModal = true;
      return;
    }

    exiting = true;
    try {
      // The preview goes away with the build, so the last screenshot has to happen first
      await flushThumbnail();
      if (appState.currentBuildId) {
        await releaseLock({ id: appState.currentBuildId });
      }
      await leaveEditor();
    } finally {
      exiting = false;
    }
  }

  async function handleSaveAndExit() {
    if (exiting) return;
    exiting = true;
    try {
      await saveBuild();
      // A saved section or template that didn't save (a conflict, say) keeps the editor open, so nothing is lost
      if (appState.libraryItem && appState.isDirty) { showExitModal = false; return; }
      await flushThumbnail();
      if (appState.currentBuildId) releaseLock({ id: appState.currentBuildId });
      await new Promise((resolve) => setTimeout(resolve, 250));
      showExitModal = false;
      await leaveEditor();
    } finally {
      exiting = false;
    }
  }

  async function handleDiscardAndExit() {
    if (exiting) return;
    exiting = true;
    try {
      if (appState.currentBuildId) releaseLock({ id: appState.currentBuildId });
      showExitModal = false;
      await new Promise((resolve) => setTimeout(resolve, 250));
      await leaveEditor();
    } finally {
      exiting = false;
    }
  }

  async function handleDuplicate() {
    const id = appState.currentBuildId;
    if (!id) return;
    if (appState.isDirty) await saveBuild();

    const result = await duplicateBuildAction(id);
    notify(result.ok ? "Duplicated. The copy is in Builds." : "Couldn't duplicate the build.");
  }

  async function handleCopyLink() {
    const id = appState.currentBuildId;
    if (!id) return;

    const [error, ok] = await attempt(copyToClipboard(`${location.origin}/preview/${id}`));
    notify(error || !ok ? "Couldn't copy the link." : "Link copied.");
  }

  // Placeholder: there is nowhere to send an edit request yet.
  // Used by the handoff: save what is unsaved (waiting for a save already under way), and say whether all of it is saved.
  async function flushSaveForHandoff(): Promise<boolean> {
    for (let waited = 0; isSaving && waited < 5000; waited += 100) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (appState.isDirty) await saveBuild();
    return !appState.isDirty;
  }

  async function openAsEditorForHandoff(id: string): Promise<boolean> {
    const result = await openBuildAction(appState, { id });
    return result.ok;
  }

  // The person editing has let go, so take the lock and reload the build as an editor.
  async function handleTakeOver() {
    const id = appState.currentBuildId;
    if (!id) return;

    const result = await openBuildAction(appState, { id });
    if (!result.ok) notify("Couldn't take over this build. Try again.");
  }

  function handleBuildMenu(action: BuildMenuAction) {
    switch (action) {
      case "save": return void saveBuild();
      case "toggle-autosave":
        autoSave = !autoSave;
        return notify(`Auto-save is ${autoSave ? "on" : "off"}.`);
      case "settings":
        settingsOpen = true;
        return;
      case "history":
        openHistory();
        return;
      case "duplicate": return void handleDuplicate();
      case "save-as-template": return openSaveAsTemplate();
      // Share opens the link and its QR code. Copy link stays a one-step copy.
      case "share":
        shareOpen = true;
        return;
      case "copy-link": return void handleCopyLink();
      case "download-html": return void handleDownloadHTML();
      case "exit": return void handleExit();
      // These have no screen behind them yet.
      default: return notify("That isn't available yet.");
    }
  }

  function handleHelp(action: HelpAction) {
    if (action === "account") return void goto("/account");
    // No tour, shortcuts sheet, changelog or contact address exists yet.
    notify("That isn't available yet.");
  }

  function handleNotificationAction(notification: AppNotification, actionId: string) {
    // A request for access: it is answered on the Users page.
    if (notification.id.startsWith("access:") && actionId === "review") {
      readNotificationIds = [...new Set([...readNotificationIds, notification.id])];
      void goto("/users");
      return;
    }
    // Wire the rest to the notification endpoint when there is one.
    console.info("Notification action", notification.id, actionId);
  }

  function isTypingTarget(target: EventTarget | null): boolean {
    const element = target as HTMLElement | null;
    return Boolean(element?.closest("input, textarea, select, [contenteditable]:not([contenteditable=\"false\"])"));
  }

  function handleKeydown(event: KeyboardEvent) {
    const ctrl = event.ctrlKey || event.metaKey;
    if (!isEditor || !appState.hasDocument) return;

    // Ctrl or Cmd + Alt + H opens Version history. Alt changes event.key on a Mac, so go by the physical key.
    // Viewers can look at the history too. A saved section or template has none.
    if (ctrl && event.altKey && event.code === "KeyH" && appState.currentBuildId) {
      event.preventDefault();
      if (historyOpen) historyOpen = false;
      else openHistory();
      return;
    }

    if (appState.isReadOnly) return;

    if (ctrl && !event.altKey && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveBuild();
      return;
    }

    // I turns Inspect on and off, unless the key is going into a field.
    if (!ctrl && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "i" && !isTypingTarget(event.target)) {
      event.preventDefault();
      appState.inspect = !appState.inspect;
    }
  }

  function handleBeforeUnload(event: BeforeUnloadEvent) {
    // A saved section or template isn't auto-saved, so ask before the tab closes with changes in it
    if (appState.libraryItem && appState.isDirty) event.preventDefault();
    // A viewer holds no lock to release.
    if (!appState.currentBuildId || appState.isViewOnly) return;
    navigator.sendBeacon(`/api/builds/${appState.currentBuildId}/release-lock`);
  }

  const handleEnhance = signout.enhance(async ({ submit }) => {
    appState.setUser(null);
    await submit();
    window.location.href = "/login";
  });

  $effect(() => {
    if (activeRoute !== "editor") {
      appState.deselectComponent();
    }
  });

  // Auto-save: a few seconds after the document turns dirty, and again after a save
  // that edits arrived during. It stops after an error or a conflict, so a failing save
  // is not retried every few seconds. Saving by hand clears that.
  // A build in one of these statuses goes back to Draft when it is saved with changes, so auto-save leaves it alone:
  // the edits wait until the person saves, or leaves and chooses to.
  const editResetsStatus = $derived(EDIT_RESETS_STATUS.includes(appState.buildStatus ?? "Draft"));
  let pausedNoticeFor: string | null = null;

  $effect(() => {
    if (!autoSave || !isEditor || !appState.currentBuildId || appState.isReadOnly) return;
    if (!appState.isDirty || isSaving) return;
    if (editResetsStatus) {
      const key = `${appState.currentBuildId}:${appState.buildStatus}`;
      if (pausedNoticeFor !== key) {
        pausedNoticeFor = key;
        notify(`Auto-save is paused while the build is ${appState.buildStatus}. Saving moves it back to Draft.`);
      }
      return;
    }
    if (save.status === "error" || save.status === "conflict") return;

    const timer = setTimeout(() => saveBuild({ auto: true }), AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    const id = appState.currentBuildId;
    // A viewer has no lock to keep alive. Refreshing would only report it lost.
    if (!id || appState.isViewOnly) return;

    const interval = setInterval(async () => {
      try {
        await refreshLock({ id });
      } catch (error) {
        reportClient(error, "lock.refresh", { buildId: id });
        save.set("conflict"); // the lock was lost; stop the user from saving over someone else
      }
    }, 3 * 60 * 1000);
    return () => clearInterval(interval);
  });
</script>

<svelte:window onbeforeunload={handleBeforeUnload} onkeydown={handleKeydown} />

{#snippet headerLeading()}
  <a href="/" class="app-title" aria-label="Page Builder home">
    <Icon viewBox="0 0 100 100" size="3rem">
      <use href="#logo" />
    </Icon>
  </a>

  {#if !isEditor}
    <span class="app-brand">Page Builder</span>
  {:else if appState.hasDocument}
    <Button size="sm" variant="ghost" loading={exiting} onclick={handleExit}>
      <Icon>
        <use href="#chevron-left" />
      </Icon>
      {exiting ? "Exiting…" : appState.isViewOnly ? "Exit viewing" : "Exit editing"}
    </Button>
    <span class="app-header-divider" aria-hidden="true"></span>
    {#if appState.isViewOnly}
      <span class="app-view-only-name" title={appState.buildName ?? ""}>{appState.buildName}</span>
      <StatusMenu status={appState.buildStatus ?? "Draft"} disabled onchange={() => {}} />
      <span class="app-view-only-pill">
        <Icon size="1rem">
          <use href="#eye" />
        </Icon>
        View only
        <!-- Someone who can't edit has no use for who is editing, or for asking to. -->
        {#if appState.can("edit")}
          ·
          {#if appState.viewOnlyFree}
            Nobody is editing
          {:else}
            {appState.viewOnlyHolder || "Someone"} is editing
          {/if}
        {/if}
      </span>
    {:else}
      {#if appState.libraryItem}
        <!-- Renamed from the Library. Builds have a status; saved sections and templates don't. -->
        <span class="app-view-only-name" title={appState.buildName ?? ""}>{appState.buildName}</span>
        <span class="app-view-only-pill">{appState.libraryItem.kind === "section" ? "Saved section" : "Template"}</span>
      {:else}
        <!-- A long name is cut with an ellipsis instead of pushing the rest of the header around.
             The full name is the tooltip, and the field shows it all while renaming. -->
        <span class="app-build-name" title={appState.buildName ?? ""}>
          <InlineEditSplitButton size="sm" variant="ghost" value={appState.buildName} bind:editMode={isRenaming} oncommit={handleRename} data-editable-label>
            {#snippet menuItems()}
              <MenuItem onclick={() => isRenaming = true}>Rename</MenuItem>
            {/snippet}
          </InlineEditSplitButton>
        </span>
        <StatusMenu status={appState.buildStatus ?? "Draft"} onchange={handleStatusChange} />
      {/if}
      <SaveStatus state={saveState} savedAt={appState.lastSavedAt} />
      <Button
        bind:ref={undoRef}
        shape="rounded-square"
        variant="ghost"
        color="neutral"
        size="sm"
        class="app-history-button"
        aria-label="Undo"
        disabled={!appState.canUndo}
        onclick={() => appState.undo()}
      >
        <Icon size="1.5rem">
          <use href="#undo" />
        </Icon>
      </Button>
      <Tooltip anchor={undoRef} placement="bottom">Undo</Tooltip>
      <Button
        bind:ref={redoRef}
        shape="rounded-square"
        variant="ghost"
        color="neutral"
        size="sm"
        class="app-history-button"
        aria-label="Redo"
        disabled={!appState.canRedo}
        onclick={() => appState.redo()}
      >
        <Icon size="1.5rem">
          <use href="#redo" />
        </Icon>
      </Button>
      <Tooltip anchor={redoRef} placement="bottom">Redo</Tooltip>
    {/if}
  {/if}
{/snippet}

{#snippet headerTrailing()}
  <!-- The preview size, copy code and build menu act on an open build, so they wait for one. -->
  {#if isEditor && appState.hasDocument}
    {#if appState.isLocked}
      <LockStatus />
    {/if}
    <!-- Turns the preview's overlay (hover and selection boxes, add section, section actions) on and off.
         Square, and in front of the preview size buttons. Nothing to inspect in view-only. -->
    {#if !appState.isReadOnly}
      <Button
        bind:ref={inspectRef}
        shape="rounded-square"
        variant={appState.inspect ? "outlined" : "ghost"}
        color="primary"
        class="app-inspect-button"
        aria-label="Inspect"
        aria-pressed={appState.inspect}
        onclick={() => (appState.inspect = !appState.inspect)}
      >
        <Icon size="1.5rem">
          <use href="#inspect" />
        </Icon>
      </Button>
      <Tooltip anchor={inspectRef} placement="bottom">
        <span class="app-inspect-tip">
          <strong>Inspect mode {appState.inspect ? "on" : "off"}</strong>
          <span>Hover a section to see it, click to edit it. Press I</span>
        </span>
      </Tooltip>
    {/if}
    <SegmentedControl
      label="Preview size"
      hideLabel
      class="app-device-toggle"
      bind:value={appState.previewMode}
    >
      <SegmentedButton
        bind:ref={desktopButtonRef}
        value="desktop"
        disabled={disabledModes.desktop}
        aria-label="Desktop view"
      >
        <Icon size="1rem">
          <use href="#desktop" />
        </Icon>
      </SegmentedButton>
      <SegmentedButton
        bind:ref={tabletButtonRef}
        value="tablet"
        disabled={disabledModes.tablet}
        aria-label="Tablet view"
      >
        <Icon size="1rem">
          <use href="#tablet" />
        </Icon>
      </SegmentedButton>
      <SegmentedButton
        bind:ref={mobileButtonRef}
        value="mobile"
        disabled={disabledModes.mobile}
        aria-label="Mobile view"
      >
        <Icon size="1rem">
          <use href="#mobile" />
        </Icon>
      </SegmentedButton>
    </SegmentedControl>
    <Tooltip anchor={desktopButtonRef}>
      {disabledModes.desktop ? "Expand the preview pane to enable desktop view" : "Desktop"}
    </Tooltip>
    <Tooltip anchor={tabletButtonRef}>
      {disabledModes.tablet ? "Expand the preview pane to enable tablet view" : "Tablet"}
    </Tooltip>
    <Tooltip anchor={mobileButtonRef}>Phone</Tooltip>
    {#if appState.isViewOnly && appState.can("edit")}
      {#if appState.viewOnlyFree}
        <Button color="primary" onclick={handleTakeOver}>Edit build</Button>
      {:else if handoff.waiting}
        <span class="app-header-waiting" role="status">Waiting for {appState.viewOnlyHolder || "them"}…</span>
        <Button
          variant="outlined"
          color="neutral"
          loading={handoff.busy === "cancel"}
          disabled={handoff.busy !== null}
          onclick={() => handoff.cancel()}
        >
          Cancel request
        </Button>
      {:else}
        <Button
          color="primary"
          loading={handoff.busy === "request"}
          disabled={handoff.busy !== null || !handoff.holderActive}
          onclick={() => handoff.request()}
        >
          Request to edit
        </Button>
      {/if}
      {#if appState.can("manageUsers") && !appState.viewOnlyFree}
        <Button variant="outlined" color="neutral" disabled={handoff.busy !== null} onclick={() => (handoff.takeOverOpen = true)}>
          Take over
        </Button>
      {/if}
    {/if}
    {#if appState.libraryItem}
      <!-- Saved by hand, to the Library. Copy code and the Build menu are for builds. -->
      <Button
        color="primary"
        loading={isSaving}
        disabled={!appState.isDirty || isSaving || appState.isReadOnly}
        onclick={saveLibraryItem}
      >
        {appState.libraryItem.kind === "section" ? "Save section" : "Save template"}
      </Button>
    {:else}
    <!-- Loading, not disabled, while it works: the spinner and the step ("Checking links...") say what is happening.
         A click while loading is ignored by the button itself. -->
    <Button
      color="primary"
      class="app-copy-button"
      loading={copy.status === "copying"}
      disabled={appState.pageTree.children.length === 0 || copy.status === "error"}
      onclick={handleCopyHTML}
    >
      {#if copy.status !== "copying"}
        <Icon size={16}>
          <use href="#content-copy" />
        </Icon>
      {/if}
      {copyButtonText}
    </Button>
    <!-- Read out by screen readers as the step changes, and when the copy is done -->
    <span class="app-visually-hidden" role="status">
      {copy.status === "copying" ? copyButtonText.replace("...", "") : copy.status === "copied" ? "Code copied" : ""}
    </span>
    {#if appState.currentBuildId}
      <BuildMenu
        {autoSave}
        canSave={appState.isDirty && !isSaving}
        viewOnly={appState.isReadOnly}
        canSaveAsTemplate={appState.can("manageTemplates")}
        onaction={handleBuildMenu}
      />
    {/if}
    {/if}
    <span class="app-header-divider" aria-hidden="true"></span>
  {/if}
  <NotificationsMenu
    {notifications}
    onmarkallread={() => (readNotificationIds = [...new Set([...readNotificationIds, ...notifications.map((n) => n.id)])])}
    onaction={handleNotificationAction}
    onsettings={() => notify("That isn't available yet.")}
  />
{/snippet}

{#snippet navigationRailEnd()}
  <AccountMenu
    name={userName}
    email={userQuery.email ?? ""}
    initials={userInitials}
    image={appState.user?.image}
    signoutForm={handleEnhance}
    onaction={handleHelp}
  />
{/snippet}

<Dialog
  title="Unsaved changes"
  bind:open={showExitModal}
  closeOnOutsideClick={false}
  closeOnEsc={false}
  hasBackdrop={true}
  hasCloseButton={false}
>
  {#snippet children()}
    <p>You have unsaved changes to "{appState.buildName}". What would you like to do before exiting?</p>
    {#if editResetsStatus}
      <p>Saving will move it from {appState.buildStatus} back to Draft.</p>
    {/if}
  {/snippet}
  {#snippet footer()}
    <div class="exit-dialog-actions">
      <Button color="primary" loading={exiting} onclick={handleSaveAndExit}>
        {exiting ? "Saving and exiting…" : "Save and exit"}
      </Button>
      <Button color="danger" variant="outlined" disabled={exiting} onclick={handleDiscardAndExit}>
        Discard changes and exit
      </Button>
      <Button variant="ghost" disabled={exiting} onclick={() => showExitModal = false}>
        Cancel
      </Button>
    </div>
  {/snippet}
</Dialog>

<LibraryConflictDialog
  bind:open={conflictOpen}
  kind={appState.libraryItem?.kind ?? "section"}
  busy={conflictBusy}
  onsaveasnew={saveLibraryItemAsNew}
  onreload={reloadLibraryItem}
/>

<SaveToLibraryDialog
  bind:open={saveSectionOpen}
  section={sectionToSave as { name: string } | null}
  brand={appState.brand}
  onsaved={(message) => notify(message)}
/>

<SaveAsTemplateDialog
  bind:open={saveTemplateOpen}
  source={templateSource}
  captureThumbnail={captureTemplateThumbnail}
  onsaved={(name) => notify(`Saved “${name}” as a template.`)}
/>

<CopyCheckDialog bind:open={copyCheckOpen} report={copyCheckReport} oncopy={copyAfterCheck} />

<ShareBuildDialog bind:open={shareOpen} buildId={appState.currentBuildId} buildName={appState.buildName ?? ""} />

<HandoffRequests {handoff} buildName={appState.buildName ?? ""} />

<TakeOverDialog
  bind:open={handoff.takeOverOpen}
  holder={appState.viewOnlyHolder}
  lastSeen={handoff.lastSeen}
  taking={handoff.busy === "takeover"}
  onconfirm={() => handoff.takeOver()}
/>

{#if handoff.lost}
  <BuildLostDialog lost={handoff.lost} ondismiss={() => handoff.dismissLost()} />
{/if}

<!-- Always mounted, so opening it slides in instead of appearing already open. -->
<BuildSettingsSheet
  bind:open={settingsOpen}
  buildId={appState.currentBuildId}
  name={appState.buildName ?? ""}
  brand={appState.brand}
  readonly={appState.isReadOnly}
  onrename={handleRename}
  onbrandchange={handleBrandChange}
  onleave={handleLeftBuild}
  onviewhistory={openHistory}
/>

<VersionHistorySheet
  bind:open={historyOpen}
  buildId={appState.currentBuildId}
  buildName={appState.buildName ?? ""}
  currentVersion={appState.currentVersion}
  dirty={appState.isDirty}
  readonly={appState.isViewOnly}
  status={appState.buildStatus ?? "Draft"}
  onrestored={handleRestored}
/>

<AppIconset />

<div class="app">
  <AppHeader leading={headerLeading} trailing={headerTrailing} />
  <NavigationRail>
    <NavigationRailItem
      href={"/editor"}
      active={activeRoute === "editor"}
      title={buildOpen ? openBuildText.charAt(0).toUpperCase() + openBuildText.slice(1) : undefined}
      data-sveltekit-preload-data="tap"
    >
      {#snippet icon()}
        <Icon>
          <use href="#editor" />
        </Icon>
      {/snippet}
      <span class="app-rail-label">
        Editor
        {#if buildOpen}
          <span class={["app-rail-status", appState.isDirty && "app-rail-status--unsaved"]} aria-hidden="true"></span>
          <span class="app-visually-hidden">, {openBuildText}</span>
        {/if}
      </span>
    </NavigationRailItem>
    <NavigationRailItem href={"/builds"} active={activeRoute === "builds"} data-sveltekit-preload-data="tap">
      {#snippet icon()}
        <Icon>
          <use href="#builds" />
        </Icon>
      {/snippet}
      Builds
    </NavigationRailItem>
    <!-- The Library is for reusing sections and templates in a build, so it is left out for someone who can't edit. -->
    {#if appState.can("edit")}
      <NavigationRailItem href="/library" active={activeRoute === "library"}>
        {#snippet icon()}
          <Icon>
            <use href="#library" />
          </Icon>
        {/snippet}
        Library
      </NavigationRailItem>
    {/if}
    {#if appState.can("manageUsers")}
      <div class="app-rail-divider" role="separator"></div>
      <NavigationRailItem href="/users" active={activeRoute === "users"} data-sveltekit-preload-data="tap">
        {#snippet icon()}
          <span class="app-rail-count-wrap">
            <Icon>
              <use href="#users" />
            </Icon>
            {#if appState.pendingRequests > 0}
              <span class="app-rail-count" aria-hidden="true">{appState.pendingRequests > 9 ? "9+" : appState.pendingRequests}</span>
            {/if}
          </span>
        {/snippet}
        Users
        {#if appState.pendingRequests > 0}
          <span class="app-visually-hidden">, {appState.pendingRequests} waiting for access</span>
        {/if}
      </NavigationRailItem>
    {/if}
    {#snippet end()}
      {@render navigationRailEnd()}
    {/snippet}
  </NavigationRail>
  {@render children?.()}
</div>

{#if notice}
  <div class="app-toast" role="status">{notice}</div>
{/if}

<style>
  /* The number of access requests waiting, on the corner of the Users icon. */
  .app-rail-count-wrap {
    position: relative;
    display: inline-flex;
  }

  .app-rail-count {
    position: absolute;
    inset-block-start: -.375rem;
    inset-inline-start: 55%;
    min-inline-size: 1rem;
    block-size: 1rem;
    padding-inline: .25rem;
    box-sizing: border-box;
    border-radius: 999px;
    background-color: #b3261e;
    color: #fff;
    font-size: .6875rem;
    font-weight: 700;
    line-height: 1rem;
    text-align: center;
  }

  /*
   * A build is open. The marker sits after the label, out of the icon's way, like the modified dot on an editor tab.
   * A ring is an open build and a filled dot is one with unsaved changes, so the two differ in shape and not only in
   * colour. The item's name says the same in words. It is positioned so the label stays centred under the icon.
   */
  .app-rail-label {
    position: relative;
  }

  .app-rail-status {
    position: absolute;
    inset-inline-start: calc(100% + .25rem);
    inset-block-start: 50%;
    translate: 0 -50%;
    inline-size: .5rem;
    block-size: .5rem;
    box-sizing: border-box;
    border: .125rem solid #2a508f;
    border-radius: 50%;
  }

  .app-rail-status--unsaved {
    border-color: #c26a00;
    background-color: #c26a00;
  }

  @media (forced-colors: active) {
    .app-rail-status {
      forced-color-adjust: none;
      border-color: Highlight;
    }

    .app-rail-status--unsaved {
      background-color: Highlight;
    }
  }

  .app-visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Sets the admin-only item apart from the everyday ones. */
  .app-rail-divider {
    align-self: stretch;
    inline-size: 2rem;
    margin-inline: auto;
    margin-block: .25rem;
    border-block-start: 1px solid #d9dce3;
  }

  .app {
    /* Every Select in the app: the same border colour as the other fields, darker on hover and focus. */
    --wcag-ui-select-border-color: #8b929c;
    --wcag-ui-select-border-color-hover: #2a508f;
    --wcag-ui-select-border-color-focus: #2a508f;
    /* Heading sizes, so a heading is the same size wherever it appears: page and panel titles, headings inside a
       panel, and the small uppercase labels that group a list. Change one here and every page follows. */
    --app-heading-page-size: 1.5rem;
    --app-heading-section-size: 1.125rem;
    --app-heading-label-size: .75rem;
    --app-heading-weight: 700;
    display: grid;
    grid-template-areas:
      "header header header"
      "rail sidebar preview";
    grid-template-columns: minmax(0, auto) minmax(0, auto) 1fr;
    grid-template-rows: minmax(0, auto) 1fr;
    height: 100dvh;
    background-color: #f1f1f1;
  }

  .app-title {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-flow: column nowrap;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    font-weight: 700;
    font-size: .75rem;
    line-height: 1;
    gap: 0;
  }

  .app-title:is(:link, :visited) {
    color: #212121;
    text-decoration: none;
  }

  .app-brand {
    font-size: 1.125rem;
    font-weight: 700;
    color: #212121;
    white-space: nowrap;
  }

  /* The editable build name. The split button fills this box and its label is cut with an ellipsis. */
  .app-build-name {
    --app-build-name-max-width: min(20rem, 30vw);

    display: inline-flex;
    flex: 0 1 auto;
    min-width: 0;
    max-width: var(--app-build-name-max-width);
  }

  .app-build-name > :global(*) {
    min-width: 0;
    max-width: 100%;
  }

  /* The name button gives up width before the menu button does, and cuts its text */
  .app-build-name :global(button:first-child) {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* View-only header: the build name and who is editing, as plain text. */
  .app-view-only-name {
    max-width: 18rem;
    overflow: hidden;
    font-size: .9375rem;
    font-weight: 700;
    color: #212121;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-view-only-pill {
    display: inline-flex;
    align-items: center;
    gap: .375rem;
    padding: .25rem .75rem;
    border-radius: 9999px;
    background: #eef1f7;
    color: #3a3f4b;
    font-size: .875rem;
    font-weight: 600;
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .app-view-only-pill {
      border: 1px solid CanvasText;
    }
  }

  /* The inspect button is a rounded square as tall as the preview size buttons beside it, with the same corners as
     the other header buttons. */

  /* Each preview size segment is a square: as wide as the control is tall, less the track padding either side. */
  :global(.app-device-toggle .wcag-ui-segmented-button__face) {
    min-width: calc(var(--wcag-ui-segmented-height) - 2 * var(--wcag-ui-segmented-track-padding));
    padding-inline: 0;
  }

  /* An inline icon in a text span sits on the baseline and ends up off-center, so center it in a flex box. */
  :global(.app-device-toggle .wcag-ui-segmented-button__text) {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* An inline svg sits on the text baseline and ends up off-center, so make it a block. */
  /* The text changes between steps while it works. A fixed width keeps the buttons beside it from moving. */
  :global(.wcag-ui-button.app-copy-button[data-loading]) {
    min-inline-size: 11.5rem;
  }

  :global(.wcag-ui-button.app-inspect-button svg) {
    display: block;
  }

  /* Undo and redo are ghost buttons: near-black, and a pale grey when there is nothing to undo or redo.
     Button already gives a disabled ghost button no fill. */
  :global(.wcag-ui-button.app-history-button) {
    --wcag-ui-button-color: #1f1f1f;
    --wcag-ui-button-disabled-font-color: #b9bcc5;
  }

  .app-inspect-tip {
    display: flex;
    flex-direction: column;
    gap: .125rem;
    padding: .25rem;
  }

  .app-inspect-tip strong {
    font-size: .875rem;
  }

  /* Tooltip corners match the buttons and menus (the library default is 3px). */
  :global(.wcag-ui-tooltip) {
    --wcag-ui-tooltip-border-radius: .5rem;
  }

  .app-header-divider {
    align-self: center;
    flex: none;
    width: 1px;
    height: 1.75rem;
    background: #d1d1d1;
  }

  .app-toast {
    position: fixed;
    inset-block-end: 1.5rem;
    inset-inline: 0;
    z-index: 600;
    width: fit-content;
    max-width: calc(100vw - 2rem);
    margin-inline: auto;
    padding: .75rem 1.25rem;
    border-radius: .5rem;
    background: #212121;
    color: #fff;
    font-size: .9375rem;
    box-shadow: 0 6px 16px rgba(0, 0, 0, .3);
  }

  .exit-dialog-actions {
    display: flex;
    gap: .75rem;
    flex-direction: row-reverse;
  }

  .app-header-waiting {
    color: #5d5d5d;
    font-size: .875rem;
    white-space: nowrap;
  }
</style>
