<script lang="ts">
  import type { LayoutProps } from "./$types";
  import type { PreviewMode } from "#lib/constants/breakpoints.ts";

  import AppSidebar from "#lib/components/app/AppSidebar.svelte";
  import PropertiesPanel from "#lib/components/app/PropertiesPanel.svelte";
  import PreviewPane from "#lib/components/app/PreviewPane.svelte";
  import { registerMenuClickSource } from "#lib/components/wcag-ui/menu-state.svelte.js";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { onMount, setContext, tick } from "svelte";
  import Popover from "#lib/components/wcag-ui/Popover.svelte";
  import SectionBrowser from "#lib/components/app/SectionBrowser.svelte";
  import { addSection, addSavedSection } from "#lib/components/app/add-section.ts";
  import { sectionConfigs } from "#lib/components/app/component-registry.ts";
  import EditorEmptyState from "#lib/components/app/EditorEmptyState.svelte";
  import ViewOnlyBanner from "#lib/components/app/ViewOnlyBanner.svelte";
  import VersionPreviewBanner from "#lib/components/app/VersionPreviewBanner.svelte";
  import LibraryEditBanner from "#lib/components/app/library/LibraryEditBanner.svelte";
  import { getSavedSection } from "#lib/api/saved-sections.remote.ts";
  import NewBuildDialog from "#lib/components/app/NewBuildDialog.svelte";
  import { openBuildAction } from "#lib/api/builds.actions.ts";
  import { getBuild, getBuildHead } from "#lib/api/builds.remote.ts";
  import { BREAKPOINTS } from "#lib/constants/breakpoints.js";
  import debounce from "#lib/utils/debounced.js";

  let { children }: LayoutProps = $props();
  const appState = getAppState();

  let previewPaneRef = $state<HTMLElement | null | undefined>(null);
  let previewOuterRef = $state<HTMLElement | null | undefined>(null);
  let iframe = $state<HTMLIFrameElement | null>(null);
  let iframeReady = $state(false);

  function sendToPreview(type: string, data: Record<string, unknown> = {}) {
    iframe?.contentWindow?.postMessage(
      { type, ...data },
      window.location.origin
    );
  }

  function sendTree() {
    iframe?.contentWindow?.postMessage(
      { type: "tree-update", tree: $state.snapshot(appState.versionPreview?.tree ?? appState.pageTree) },
      window.location.origin
    );
  }

  setContext("sendToPreview", sendToPreview);

  // The editor shows one build at a time. Without one it shows the empty screen instead.
  const hasBuild = $derived(appState.hasDocument);
  let isNewBuildOpen = $state(false);

  // Shared with the editor page, which renders the picker inside the sidebar.
  // `index` is where the next section goes when the picker is opened from the preview's plus buttons.
  const picker = $state<{ open: boolean; index: number | null }>({ open: false, index: null });
  setContext("sectionPicker", picker);

  // Add section as a popover, opened from the plus buttons on a section's edges in the preview.
  // The popover anchors to a stand-in element in this document, placed over where the plus button is in the iframe
  // (CSS anchor positioning can't reach across the frame).
  let addOpen = $state(false);
  let addAnchor = $state<HTMLElement | null>(null);
  let addIndex = $state(0);
  let addEdge = $state<"top" | "bottom">("bottom");
  let addBox = $state({ left: 0, top: 0, width: 0, height: 0 });
  let addPicked = false;

  async function openAddPopover(index: number, edge: "top" | "bottom", rect: typeof addBox) {
    const frame = iframe?.getBoundingClientRect();
    if (!frame) {
      picker.index = index;
      picker.open = true;
      return;
    }
    addPicked = false;
    addIndex = index;
    addEdge = edge;
    addBox = { left: frame.left + rect.left, top: frame.top + rect.top, width: rect.width, height: rect.height };
    await tick();
    addOpen = true;
    // The preview keeps that section and plus button showing while the popover is open
    sendToPreview("preview-adding", { edge });
  }

  function pickSection(name: string) {
    if (!addSection(appState, name, addIndex)) return;
    addPicked = true;
    addOpen = false;
    sendToPreview("preview-select", { path: String(addIndex) });
  }

  async function pickSaved(id: string) {
    const index = addIndex;
    if (!(await addSavedSection(appState, id, index))) return;
    addPicked = true;
    addOpen = false;
    sendToPreview("preview-select", { path: String(index) });
  }

  // Closed without adding anything (Escape, a click elsewhere): focus goes back to the plus button
  let addWasOpen = false;
  $effect(() => {
    const open = addOpen;
    if (addWasOpen && !open) sendToPreview("preview-adding", { edge: null });
    if (addWasOpen && !open && !addPicked) {
      iframe?.focus();
      sendToPreview("preview-focus-add");
    }
    addWasOpen = open;
  });

  const isPageEmpty = $derived(appState.pageTree.children.length === 0);

  onMount(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const unregister = registerMenuClickSource((close) => {
      const handler = (event: MessageEvent) => {
        if (event.data?.type === "preview-click") {
          close();
          const raw = event.data.path as string | null;
          if (overlayOn && raw && appState.pageTree.children.length > 0) {
            const path = raw.split(",").map(Number);
            appState.selectComponent(path);
            sendToPreview("preview-select", { path: raw });
          }
        }
      };
      window.addEventListener("message", handler, { signal });
      return () => window.removeEventListener("message", handler);
    });

    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin) return;

      if (event.data?.type === "preview-ready") {
        iframeReady = true;
        sendTree();
      }

      // The plus buttons on a section's top and bottom edge in the preview
      if (event.data?.type === "preview-add-section") {
        const index = event.data.index;
        if (appState.isReadOnly || appState.isSectionEdit || !Number.isInteger(index)) return;
        if (index < 0 || index > appState.pageTree.children.length) return;
        const rect = event.data.rect;
        if (rect && [rect.left, rect.top, rect.width, rect.height].every(Number.isFinite)) {
          openAddPopover(index, event.data.edge === "top" ? "top" : "bottom", rect);
        } else {
          picker.index = index;
          picker.open = true;
        }
        return;
      }

      // The page scrolled or was clicked: the popover's anchor spot is stale
      if (event.data?.type === "preview-scroll" || event.data?.type === "preview-click") {
        if (addOpen) addOpen = false;
      }

      // Duplicate, hide or show, and delete, from the bar under a selected section
      if (event.data?.type === "preview-action") {
        const { action, path: raw } = event.data;
        if (appState.isReadOnly || typeof raw !== "string") return;
        const path = raw.split(",").map(Number);
        if (path.length === 0 || path.some((part) => !Number.isInteger(part))) return;

        if (action === "duplicate") {
          if (appState.duplicateComponent(path)) {
            // The copy is right after the original, and is what gets selected
            const copy = [...path.slice(0, -1), path[path.length - 1] + 1];
            appState.selectComponent(copy);
            sendToPreview("preview-select", { path: copy.join(",") });
          }
        } else if (action === "toggle-hidden") {
          appState.toggleHidden(path);
        } else if (action === "delete") {
          if (appState.removeComponent(path)) {
            appState.deselectComponent();
            sendToPreview("preview-select", { path: null });
            sendToPreview("preview-hover", { path: null });
          }
        }
        return;
      }

      if (event.data?.type === "preview-move") {
        const { path: raw, device, x, y, start } = event.data;
        if (typeof raw !== "string" || !["mobile", "tablet", "desktop"].includes(device)) return;
        // null means that axis can't move
        if ((x !== null && typeof x !== "number") || (y !== null && typeof y !== "number")) return;

        const path = raw.split(",").map(Number);
        if (path.some((part) => !Number.isInteger(part))) return;

        // The first move of a drag selects the item, so its properties open beside it
        if (start) {
          appState.selectComponent(path);
          sendToPreview("preview-select", { path: raw });
        }
        appState.setFreeformPosition(path, device, x, y);
        return;
      }

      if (event.data?.type === "preview-hover") {
        if (!overlayOn || appState.pageTree.children.length === 0) return;
        const raw = event.data.path as string | null;

        if (!raw) {
          appState.hoverComponent(null);
          return;
        }

        appState.hoverComponent(raw.split(",").map(Number));
        sendToPreview("preview-hover", { path: raw });
      }
    }, { signal });

    document.addEventListener("click", (event) => {
      const target = event.target as Element | null;
      if (!target) return;

      // ignore clicks inside the sidebar or on the iframe itself
      const inSidebar = target.closest("[data-sidebar-panel]");
      const onIframe = target.closest("iframe");
      const inEditableLabel = target.closest("[data-editable-label]");

      if (!inSidebar && !onIframe && !inEditableLabel) {
        appState.hoverComponent(null);
        sendToPreview("preview-hover", { path: null });
        sendToPreview("preview-select", { path: null });
      }
    }, { signal });

    return () => {
      unregister();
      controller.abort();
    };
  });

  // The preview pane only exists while a build is open, so the observer follows the element
  // instead of being set up once on mount.
  $effect(() => {
    const outer = previewOuterRef;
    if (!outer) return;

    const handleResize = debounce((entries: ResizeObserverEntry[]) => {
      const { width } = entries[0].contentRect;
      appState.setPreviewPaneWidth(width);

      let newMode: PreviewMode;
      if (width >= BREAKPOINTS.desktop) {
        newMode = "desktop";
      } else if (width >= BREAKPOINTS.tablet) {
        newMode = "tablet";
      } else {
        newMode = "mobile";
      }

      // Only auto-switch down, never up
      const modeOrder: PreviewMode[] = ["mobile", "tablet", "desktop"];
      const currentIndex = modeOrder.indexOf(appState.previewMode);
      const newIndex = modeOrder.indexOf(newMode);

      if (newIndex < currentIndex && newMode !== appState.previewMode) {
        appState.previewMode = newMode;
      }
    }, 150);

    const observer = new ResizeObserver(handleResize);
    observer.observe(outer);

    return () => {
      observer.disconnect();
      handleResize.cancel();
    };
  });

  $effect(() => {
    // Nothing is selected in the preview while viewing
    const path = appState.isReadOnly ? null : (appState.selectedComponentPath?.join(",") ?? null);
    sendToPreview("preview-select", { path });
  });

  // A view-only editor can't change the page, so the preview hides its add and section controls
  // The overlay is for editing: off while viewing, and off when Inspect is toggled off in the top bar
  const overlayOn = $derived(!appState.isReadOnly && appState.inspect);

  $effect(() => {
    const value = overlayOn;
    if (iframeReady) sendToPreview("preview-overlay", { value });
  });

  $effect(() => {
    const readonly = appState.isReadOnly;
    if (iframeReady) sendToPreview("preview-readonly", { value: readonly });
  });

  // A saved section is one section: the preview drops its plus buttons and the copy and delete buttons
  $effect(() => {
    const single = appState.isSectionEdit;
    if (iframeReady) sendToPreview("preview-single", { value: single });
  });

  $effect(() => {
    // Re-runs whenever pageTree changes
    const _ = appState.pageTree;
    const __ = appState.versionPreview;
    if (iframeReady) sendTree();
  });

  // The banner of a saved section says how many builds hold a copy, which the library already counts.
  // Loaded when the section opens. It is only for the banner, so a failure just leaves the number out.
  let usedIn = $state<number | undefined>(undefined);
  $effect(() => {
    // The kind and id, not the item: saving replaces the item with a new revision, which needs no new lookup
    const kind = appState.libraryItem?.kind;
    const id = appState.libraryItem?.id;
    usedIn = undefined;
    if (kind !== "section" || !id) return;
    let stale = false;
    getSavedSection({ id })
      .then((detail) => { if (!stale) usedIn = detail.usages.length; })
      .catch(() => {});
    return () => { stale = true; };
  });

  // View-only: someone else is editing, so check on them now and then. The cheap header query runs
  // every few seconds; the full build is only fetched when its version has moved. Their edits reach the
  // database through auto-save, so what shows here trails what they see by a few seconds.
  const VIEW_ONLY_POLL_MS = 8000;

  $effect(() => {
    const current = appState.currentBuildId;
    if (!current || !appState.isViewOnly) return;

    // A string from here on. TypeScript doesn't carry the check above into the function declaration below,
    // which is hoisted, so a plain `id` there is still string | null.
    const id: string = current;
    let stopped = false;

    async function check() {
      if (stopped || document.hidden) return;
      try {
        // Both are cached by their arguments, so ask for fresh copies.
        const headRequest = getBuildHead({ id });
        await headRequest.refresh();
        const head = await headRequest;
        if (stopped || appState.currentBuildId !== id || !appState.isViewOnly) return;

        appState.setViewOnlyHolder(head.lock_active ? (head.locked_by_name ?? "") : null);

        if (head.version !== appState.currentVersion) {
          const fullRequest = getBuild({ id });
          await fullRequest.refresh();
          const full = await fullRequest;
          if (stopped || appState.currentBuildId !== id || !appState.isViewOnly) return;
          appState.applyRemoteBuild(full.content, full.version, full.name, full.status);
        }
      } catch (error) {
        console.error("Couldn't refresh the build being viewed:", error);
      }
    }

    const interval = setInterval(check, VIEW_ONLY_POLL_MS);
    const onVisible = () => { if (!document.hidden) check(); };
    document.addEventListener("visibilitychange", onVisible);
    check();

    return () => {
      stopped = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  });
</script>

{#snippet workspace()}
  <AppSidebar>
    {@render children?.()}
    <!-- Properties panels are off while viewing. -->
    {#if !appState.isViewOnly}
      <PropertiesPanel title={
        appState.selectedSection === "page" ? "Page" :
        appState.selectedSection === "heading" ? "Heading" :
        appState.selectedComponent?.meta.label
      } />
    {/if}
  </AppSidebar>

  <PreviewPane maxWidth="{appState.previewWidth}px" bind:ref={previewPaneRef} bind:outerRef={previewOuterRef}>
    {#if appState.userResolved && appState.user}
      <div class="app-editor-preview__stage">
        <iframe
          bind:this={iframe}
          src="/preview"
          title="Page preview"
          id="preview-iframe"
          class="app-editor-preview__frame"
        ></iframe>

        <!-- Where the Add section popover points: over the plus button inside the preview frame. -->
        <div
          bind:this={addAnchor}
          class="app-editor-preview__add-anchor"
          aria-hidden="true"
          style:left="{addBox.left}px"
          style:top="{addBox.top}px"
          style:width="{addBox.width}px"
          style:height="{addBox.height}px"
        ></div>

        {#if isPageEmpty}
          <div class="app-editor-preview__empty">
            {#if appState.isViewOnly}
              <p class="app-editor-preview__empty-title">Nothing on this page yet</p>
              <p class="app-editor-preview__empty-text">Sections appear here as they are added.</p>
            {:else}
              <button
                type="button"
                class="app-editor-preview__empty-add"
                aria-label="Add your first section"
                onclick={() => (picker.open = true)}
              >
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
                  <path d="M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z" />
                </svg>
              </button>
              <p class="app-editor-preview__empty-title">Your page is empty</p>
              <p class="app-editor-preview__empty-text">Add your first section here or from the panel on the left.</p>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
  </PreviewPane>
{/snippet}

{#if !appState.isViewOnly}
  <Popover
    anchor={addAnchor}
    bind:open={addOpen}
    placement={addEdge === "top" ? "top" : "bottom"}
    gap={8}
    label="Add section"
    elevation={8}
    class="app-add-popover"
  >
    {#if addOpen}
      <SectionBrowser sections={sectionConfigs} onpick={pickSection} onpicksaved={pickSaved} onclose={() => (addOpen = false)} />
    {/if}
  </Popover>
{/if}

{#if hasBuild}
  {#if appState.libraryItem}
    <!-- A saved section or template: the banner says what is being changed, above the sidebar and the preview. -->
    <div class="app-editor-view-only">
      <LibraryEditBanner
        kind={appState.libraryItem.kind}
        name={appState.buildName ?? ""}
        usedIn={appState.libraryItem.kind === "section" ? usedIn : undefined}
      />
      <div class="app-editor-view-only__body">
        {@render workspace()}
      </div>
    </div>
  {:else if appState.isViewOnly}
    <!-- The banner sits above the sidebar and the preview, so they share a wrapper with their own grid. -->
    <div class="app-editor-view-only">
      <ViewOnlyBanner holder={appState.viewOnlyHolder} free={appState.viewOnlyFree} />
      {#if appState.isPreviewingVersion}
        <VersionPreviewBanner />
      {/if}
      <div class="app-editor-view-only__body">
        {@render workspace()}
      </div>
    </div>
  {:else if appState.isPreviewingVersion}
    <!-- Same wrapper as view-only: the banner sits above the sidebar and the preview. -->
    <div class="app-editor-view-only">
      <VersionPreviewBanner />
      <div class="app-editor-view-only__body">
        {@render workspace()}
      </div>
    </div>
  {:else}
    {@render workspace()}
  {/if}
{:else}
  <EditorEmptyState
    onnewbuild={() => (isNewBuildOpen = true)}
    onopen={(build, options) => openBuildAction(appState, build, options)}
  />
{/if}

<NewBuildDialog bind:open={isNewBuildOpen} />

<style>
  /* Spans the sidebar and preview columns of the app grid, with the banner as a row above them. */
  .app-editor-view-only {
    grid-area: sidebar / sidebar / preview / preview;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    min-width: 0;
    min-height: 0;
  }

  /* Same columns as the app grid, so the sidebar and preview keep the areas they already name. */
  .app-editor-view-only__body {
    display: grid;
    grid-template-areas: "sidebar preview";
    grid-template-columns: minmax(0, auto) minmax(0, 1fr);
    min-width: 0;
    min-height: 0;
  }

  /* Stand-in for the plus button inside the iframe. It only gives the popover something to anchor to. */
  .app-editor-preview__add-anchor {
    position: fixed;
    pointer-events: none;
  }

  :global(.app-add-popover) {
    display: flex;
    flex-direction: column;
    width: min(36rem, calc(100vw - 1rem));
    max-height: min(34rem, 75vh);
    padding-block: .75rem 0 !important;
    border-radius: .75rem !important;
    overflow: hidden !important;
  }

  .app-editor-preview__stage {
    position: relative;
    width: 100%;
    height: 100%;
  }

  /* Covers the preview while the page has no sections. */
  .app-editor-preview__empty {
    position: absolute;
    inset: .75rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: .5rem;
    padding: 1rem;
    border: 1.5px dashed #aab4cc;
    border-radius: .5rem;
    background-color: #f6f7fb;
    text-align: center;
  }

  .app-editor-preview__empty-add {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    margin-block-end: .5rem;
    border: 0;
    border-radius: 50%;
    background-color: #2a508f;
    color: #fff;
    cursor: pointer;
  }

  .app-editor-preview__empty-add:hover { background-color: #1f3f73; }

  .app-editor-preview__empty-add:focus-visible {
    outline: 2px solid #2a508f;
    outline-offset: 2px;
  }

  .app-editor-preview__empty-title {
    margin: 0;
    font-size: .875rem;
    font-weight: 700;
  }

  .app-editor-preview__empty-text {
    margin: 0;
    max-width: 20rem;
    font-size: .8125rem;
    color: #5b6070;
  }

  .app-editor-preview__frame {
    display: block;
    border: none;
    width: 100%;
    height: 100%;
  }
</style>
