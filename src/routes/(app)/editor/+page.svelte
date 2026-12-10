<script lang="ts">
  import { onDestroy, getContext, tick } from "svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import AppSidebarHeader from "#lib/components/app/AppSidebarHeader.svelte";
  import PageStructure from "#lib/components/app/PageStructure.svelte";
  import SectionPicker from "#lib/components/app/SectionPicker.svelte";
  import type { InsertOption, SectionInfo } from "#lib/components/app/section-types.ts";
  import { addSection as insertSection, addSavedSection } from "#lib/components/app/add-section.ts";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { sectionConfigs } from "#lib/components/app/component-registry.ts";
  import ScrollableArea from "#lib/components/wcag-ui/ScrollableArea.svelte";

  const appState = getAppState();

  const sendToPreview = getContext<(type: string, data?: Record<string, unknown>) => void>("sendToPreview");
  // Shared with the editor layout, which also opens the picker from the empty preview.
  const picker = getContext<{ open: boolean; index: number | null }>("sectionPicker");

  const sections: SectionInfo[] = sectionConfigs;

  let addSectionButtonRef = $state<HTMLButtonElement | null>(null);
  let insertIndex = $state(0);

  const shownTree = $derived(appState.versionPreview?.tree ?? appState.pageTree);
  const topLevel = $derived(shownTree.children);
  const isEmpty = $derived(topLevel.length === 0);

  const insertOptions = $derived<InsertOption[]>([
    ...(topLevel.length > 0 ? [{ index: 0, label: "at the top" }] : []),
    ...topLevel.map((child, i) => ({
      index: i + 1,
      label: i === topLevel.length - 1 ? `at the end, after ${labelOf(child)}` : `after ${labelOf(child)}`,
    })),
    ...(topLevel.length === 0 ? [{ index: 0, label: "at the top" }] : []),
  ]);

  function labelOf(node: (typeof topLevel)[number]): string {
    // Children of the root can be typed as any tree node, so narrow to a component first.
    return node.type === "component" ? (node.meta?.label ?? node.name) : "section";
  }

  // Opening the picker (from here or from the empty preview) starts at the selected
  // section's position, or at the end when nothing is selected.
  let wasOpen = false;
  $effect(() => {
    const open = picker.open;
    const requested = picker.index;
    if (open && requested !== null) {
      // Opened from a plus button in the preview: insert exactly there
      insertIndex = Math.min(requested, topLevel.length);
      picker.index = null;
    } else if (open && !wasOpen) {
      const selectedTop = appState.selectedComponentPath?.[0];
      insertIndex = selectedTop !== undefined ? selectedTop + 1 : topLevel.length;
    }
    // Opened some other way next time (the empty preview's button), it starts on Sections again.
    if (!open) pickerTab = "sections";
    wasOpen = open;
  });

  // Which tab the picker opens on: the Library tab from Insert from the library, Sections otherwise.
  let pickerTab = $state<"sections" | "library">("sections");

  function openPicker() {
    pickerTab = "sections";
    picker.open = true;
  }

  function openLibrary() {
    pickerTab = "library";
    picker.open = true;
  }

  async function closePicker() {
    picker.open = false;
    // Put focus back where the person was.
    await tick();
    addSectionButtonRef?.focus();
  }

  function addSection(name: string, index: number) {
    // Back to the page structure, with the new section selected so its properties panel opens.
    if (insertSection(appState, name, index)) picker.open = false;
  }

  async function addSaved(id: string, index: number) {
    if (await addSavedSection(appState, id, index)) picker.open = false;
  }

  // Leaving the editor tab does not close the build. The app layout keeps the build, its unsaved edits, the
  // auto-save and the lock heartbeat alive, so the Editor tab brings you back to it. Only the Exit button
  // (handleExit in the app layout) clears it and releases the lock.
  onDestroy(() => {
    picker.open = false;
    sendToPreview("preview-select", { path: null });
    sendToPreview("preview-hover", { path: null });
  });
</script>

<svelte:head>
  <title>Editor - Page Builder</title>
</svelte:head>

{#if picker.open && !appState.isReadOnly && !appState.isSectionEdit}
  <SectionPicker {sections} {insertOptions} bind:insertIndex initialTab={pickerTab} onpick={addSection} onpicksaved={addSaved} onclose={closePicker} />
{:else}
  <AppSidebarHeader title="Page structure">
    {#snippet action()}
      {#if appState.isReadOnly}
        <!-- Placeholder: there is no comments feature yet. -->
        <Button variant="outlined" color="neutral" size="sm" disabled title="Coming soon">
          <Icon size="1rem">
            <path d="M20,2H4A2,2 0 0,0 2,4V22L6,18H20A2,2 0 0,0 22,16V4A2,2 0 0,0 20,2M20,16H5.17L4,17.17V4H20V16Z" />
          </Icon>
          Comments
        </Button>
      {:else if isEmpty}
        <Button variant="outlined" color="neutral" size="sm" onclick={() => appState.editSection("page")}>
          Page settings
        </Button>
      {/if}
      {#if !isEmpty && !appState.versionPreview}
        <span class="app-editor-panel__tree-actions">
          <Button variant="ghost" color="neutral" size="sm" shape="rounded-square" aria-label="Collapse all sections" title="Collapse all" onclick={() => appState.setAllSectionsExpanded(false)}>
            <Icon size={16}>
              <path d="M7.41,18.59L8.83,20L12,16.83L15.17,20L16.58,18.59L12,14L7.41,18.59M16.59,5.41L15.17,4L12,7.17L8.83,4L7.41,5.41L12,10L16.59,5.41Z" />
            </Icon>
          </Button>
          <Button variant="ghost" color="neutral" size="sm" shape="rounded-square" aria-label="Expand all sections" title="Expand all" onclick={() => appState.setAllSectionsExpanded(true)}>
            <Icon size={16}>
              <path d="M12,18.17L8.83,15L7.41,16.41L12,21L16.59,16.41L15.17,15M12,5.83L15.17,9L16.59,7.59L12,3L7.41,7.59L8.83,9L12,5.83Z" />
            </Icon>
          </Button>
        </span>
      {/if}
    {/snippet}
  </AppSidebarHeader>

  <ScrollableArea>
    <div class="app-editor-panel__content">
      {#if isEmpty && appState.isReadOnly}
        <div class="app-editor-panel__empty">
          <h3 class="app-editor-panel__empty-title">No sections yet</h3>
          <p class="app-editor-panel__empty-text">Sections show up here as they are added.</p>
        </div>
      {:else if isEmpty}
        <div class="app-editor-panel__empty">
          <div class="app-editor-panel__empty-icon" aria-hidden="true">
            <Icon size="1.5rem"><use href="#logo" /></Icon>
          </div>
          <h3 class="app-editor-panel__empty-title">No sections yet</h3>
          <p class="app-editor-panel__empty-text">
            Add a section to start building. Sections show up here in the order they appear on the page.
          </p>
          <Button color="primary" onclick={openPicker}>
            <Icon size="1rem"><path d="M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z" /></Icon>
            Add section
          </Button>
          <Button variant="ghost" color="primary" size="sm" onclick={openLibrary}>
            <Icon size="1rem"><use href="#library" /></Icon>
            Insert from the library
          </Button>
        </div>
      {:else}
        <PageStructure pageTree={shownTree} />
      {/if}
    </div>
  </ScrollableArea>

  <div class="app-editor-panel__footer">
    {#if appState.isReadOnly}
      <p class="app-editor-panel__footer-note">Add Section is off while you are viewing.</p>
    {:else if appState.isSectionEdit}
      <p class="app-editor-panel__footer-note">A saved section is one section, so there is nothing to add.</p>
    {:else}
      <Button variant="outlined" color="primary" bind:ref={addSectionButtonRef} fullWidth onclick={openPicker}>
        <Icon size="1rem"><path d="M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z" /></Icon>
        Add section
      </Button>
    {/if}
  </div>
{/if}

<style>
  .app-editor-panel__tree-actions {
    display: inline-flex;
    gap: 0.25rem;
  }

  .app-editor-panel__content {
    display: flex;
    flex-direction: column;
    padding-block: .25rem 1rem;
    padding-inline: 0.5rem;
    gap: 1rem;
  }

  .app-editor-panel__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: .5rem;
    padding: 2rem .75rem 1rem;
    text-align: center;
  }

  .app-editor-panel__empty-icon {
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    border-radius: .75rem;
    background-color: #e4eaf7;
    color: #2a508f;
  }

  .app-editor-panel__empty-title {
    margin: .5rem 0 0;
    font-size: .875rem;
    font-weight: 700;
  }

  .app-editor-panel__empty-text {
    margin: 0 0 .5rem;
    font-size: .75rem;
    line-height: 1.35;
    color: #5b6070;
  }

  /* Pinned to the bottom of the panel, dashed so it reads as "add another". */
  .app-editor-panel__footer {
    padding: .75rem;
    border-block-start: 1px solid #e3e5ea;
  }

  .app-editor-panel__footer :global(button) {
    border-style: dashed;
  }

  .app-editor-panel__footer-note {
    margin: 0;
    font-size: .8125rem;
    color: #5b6070;
  }
</style>
