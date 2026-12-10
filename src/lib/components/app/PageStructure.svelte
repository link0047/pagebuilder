<script lang="ts">
  import type { PageTreeNode } from "#lib/components/page-tree.types.ts";

  import { getContext } from "svelte";
  import PageStructure from "./PageStructure.svelte";
  import PageStructureItem from "./PageStructureItem.svelte";
  import Tree from "#lib/components/wcag-ui/Tree.svelte";
  import TreeItem from "#lib/components/wcag-ui/TreeItem.svelte";
  import Separator from "#lib/components/wcag-ui/Separator.svelte";
  import Button from "#lib/components/wcag-ui/Button.svelte";
  import Icon from "#lib/components/wcag-ui/Icon.svelte";
  import AddChildMenu from "#lib/components/app/AddChildMenu.svelte";
  import SectionMenu from "#lib/components/app/SectionMenu.svelte";
  import { getAppState } from "#lib/components/app/app-state.svelte.ts";
  import { childConfigs, componentIcons, componentRegistry, type ChildOption } from "#lib/components/app/component-registry.ts";
  import { draggable, type DraggableOptions } from "#lib/components/wcag-ui/attachments/draggable.ts";
  import debounce from "#lib/utils/debounced.js";
  import { withBrandDefaults } from "#lib/components/app/brand-defaults.ts";

  export type Props = {
    pageTree?: PageTreeNode;
    path?: number[];
  };

  let { pageTree, path = [] }: Props = $props();

  const sendToPreview = getContext<(type: string, data?: Record<string, unknown>) => void>("sendToPreview");
  let appState = getAppState();
  let addChildButtonRef = $state<HTMLButtonElement>();

  // View-only: the tree still shows the page and highlights sections, but nothing in it can change.
  // The Page and Heading rows open settings panels, so they go too.
  const viewOnly = $derived(appState.isReadOnly);

  let childConfig = $derived(
    pageTree?.type === "component" ? (childConfigs[pageTree.name] ?? null) : null
  );

  let isKnownComponent = $derived(
    pageTree?.type === "component" && pageTree.name in componentRegistry
  );

  const isHovered = $derived(appState.hoveredComponentPath?.join(",") === path.join(","));

  const debouncedHover = debounce((path: string) => {
    sendToPreview("preview-scroll-to", { path });
    // The overlay is for editing, so while viewing the preview only scrolls to the section.
    if (!appState.isReadOnly) sendToPreview("preview-hover", { path });
  }, 300);

  function handlePointerOver(event: PointerEvent) {
    const el = (event.target as Element)?.closest("[data-tree-item-path]") as HTMLElement | null;
    if (el?.dataset.treeItemPath !== path.join(",")) return;
    debouncedHover(path.join(","));
  }

  function handlePointerOut(event: PointerEvent) {
    const related = event.relatedTarget as Node | null;
    if (related && (event.currentTarget as HTMLElement).contains(related)) return;
    debouncedHover.cancel();
    if (!appState.isReadOnly) sendToPreview("preview-hover", { path: null });
  }

  function editProperties() {
    if (path.length === 0) return;

    // Viewing never selects: the overlay stays off and there is no properties panel. Scroll to the section instead.
    if (appState.isReadOnly) {
      sendToPreview("preview-scroll-to", { path: path.join(",") });
      return;
    }

    appState.selectComponent(path);
    sendToPreview("preview-select", { path: path.join(",") });
  }

  // Rows are dragged by their grip, or moved with Alt + arrow keys, among their siblings at any depth. The page tree
  // is what changes, and the keyed {#each} below moves the rows, so the attachment leaves the DOM alone.
  const dragOptions: DraggableOptions = {
    itemSelector: "[data-tree-item-path]",
    handle: "[data-page-structure-drag-handle]",
    axis: "y",
    moveElements: false,
    disabled: () => appState.isReadOnly,
    label: (item) => item.querySelector(".app-page-structure-item__label")?.textContent?.trim() || "Section",
    onReorder: ({ from, to, item }) => {
      const itemPath = item.dataset.treeItemPath?.split(",").map(Number);
      if (!itemPath || itemPath.some(Number.isNaN)) return;
      // from and to count the rows on screen. The page tree's own index moves by the same distance.
      appState.reorderComponent(itemPath, itemPath[itemPath.length - 1] + (to - from));
    },
  };

  function deleteSection() {
    if (!appState.removeComponent(path)) return;
    appState.deselectComponent();
    sendToPreview("preview-select", { path: null });
    sendToPreview("preview-hover", { path: null });
  }

  function addChild(option: ChildOption) {
    if (!childConfig || pageTree?.type !== "component") return;

    appState.insertComponent(
      withBrandDefaults(
        {
          type: "component",
          name: option.childName,
          props: option.defaultProps,
          data: {},
          meta: {
            locked: false,
            hidden: false,
            label: option.defaultMeta.label ?? option.childName,
            ...option.defaultMeta,
          },
          children: option.defaultChildren,
        },
        appState.brand
      ),
      path
    );
  }
</script>

{#snippet sectionMenu(anchor: HTMLElement)}
  <SectionMenu {anchor} {path} showDelete={false} />
{/snippet}

<!-- Hide and Delete sit in the row, before the More button. A saved section is one section, so it can't be deleted. -->
{#snippet sectionActions()}
  {@const hidden = pageTree?.type === "component" && !!pageTree.meta.hidden}
  <!-- A hidden section keeps its eye shown, as the mark of its state. -->
  <span class="app-page-structure__keep" data-keep-visible={hidden ? "" : undefined}>
    <Button
      variant="ghost"
      size="sm"
      shape="rounded-square"
      aria-label={hidden ? "Show section" : "Hide section"}
      aria-pressed={hidden}
      title={hidden ? "Show" : "Hide"}
      onclick={() => appState.toggleHidden(path)}
    >
      <Icon size={16}>
        {#if hidden}
          <path d="M11.83,9L15,12.16C15,12.11 15,12.05 15,12A3,3 0 0,0 12,9C11.94,9 11.89,9 11.83,9M7.53,9.8L9.08,11.35C9.03,11.56 9,11.77 9,12A3,3 0 0,0 12,15C12.22,15 12.44,14.97 12.65,14.92L14.2,16.47C13.53,16.8 12.79,17 12,17A5,5 0 0,1 7,12C7,11.21 7.2,10.47 7.53,9.8M2,4.27L4.28,6.55L4.73,7C3.08,8.3 1.78,10 1,12C2.73,16.39 7,19.5 12,19.5C13.55,19.5 15.03,19.2 16.38,18.66L16.81,19.08L19.73,22L21,20.73L3.27,3M12,7A5,5 0 0,1 17,12C17,12.64 16.87,13.26 16.64,13.82L19.57,16.75C21.07,15.5 22.27,13.86 23,12C21.27,7.61 17,4.5 12,4.5C10.6,4.5 9.26,4.76 8,5.2L10.17,7.35C10.74,7.13 11.35,7 12,7Z" />
        {:else}
          <path d="M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z" />
        {/if}
      </Icon>
    </Button>
  </span>
  {#if !(appState.isSectionEdit && path.length === 1)}
    <Button
      variant="ghost"
      size="sm"
      shape="rounded-square"
      aria-label="Delete section"
      title="Delete"
      onclick={deleteSection}
    >
      <Icon size={16}><use href="#delete" /></Icon>
    </Button>
  {/if}
{/snippet}

{#snippet addAction(label: string, onclick: () => void)}
  <TreeItem>
    {#snippet text()}
      <!-- Enter and Space stay with the button. The tree would otherwise cancel them. -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="app-page-structure__add-action"
        onkeydown={(event) => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }}
        onkeyup={(event) => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }}
      >
        <button
          class="app-page-structure__add-button"
          type="button"
          bind:this={addChildButtonRef}
          {onclick}
        >
          <Icon size="1.125rem">
            <use href="#plus" />
          </Icon>
          {label}
        </button>
      </div>
    {/snippet}
  </TreeItem>
{/snippet}

{#if pageTree?.type === "root" && pageTree.children.length > 0}
  <div {@attach draggable(dragOptions)}>
  <Tree>
    {#if !viewOnly}
    <TreeItem>
      {#snippet text()}
        <PageStructureItem
          label="Page"
          onclick={() => appState.editSection("page")}
        />
      {/snippet}
    </TreeItem>
    {#if appState.pageSettings.wrapper !== false}
      <Separator gap="0.25rem" color="var(--app-page-structure-separator-color)" />
      <TreeItem>
        {#snippet text()}
          <PageStructureItem
            label="Heading"
            onclick={() => appState.editSection("heading")}
          >
            {#snippet actions()}
              <Button
                variant="ghost"
                size="sm"
                shape="rounded-square"
                aria-label={appState.pageHeading.hidden ? "Show heading" : "Hide heading"}
                onclick={() => appState.updatePageHeading({ hidden: !appState.pageHeading.hidden })}
              >
                <Icon size={16}>
                  {#if appState.pageHeading.hidden}
                    <path d="M11.83,9L15,12.16C15,12.11 15,12.05 15,12A3,3 0 0,0 12,9C11.94,9 11.89,9 11.83,9M7.53,9.8L9.08,11.35C9.03,11.56 9,11.77 9,12A3,3 0 0,0 12,15C12.22,15 12.44,14.97 12.65,14.92L14.2,16.47C13.53,16.8 12.79,17 12,17A5,5 0 0,1 7,12C7,11.21 7.2,10.47 7.53,9.8M2,4.27L4.28,6.55L4.73,7C3.08,8.3 1.78,10 1,12C2.73,16.39 7,19.5 12,19.5C13.55,19.5 15.03,19.2 16.38,18.66L16.81,19.08L19.73,22L21,20.73L3.27,3M12,7A5,5 0 0,1 17,12C17,12.64 16.87,13.26 16.64,13.82L19.57,16.75C21.07,15.5 22.27,13.86 23,12C21.27,7.61 17,4.5 12,4.5C10.6,4.5 9.26,4.76 8,5.2L10.17,7.35C10.74,7.13 11.35,7 12,7Z" />
                  {:else}
                    <path d="M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z" />
                  {/if}
                </Icon>
              </Button>
            {/snippet}
          </PageStructureItem>
        {/snippet}
      </TreeItem>
    {/if}
    <Separator gap="0.25rem" color="var(--app-page-structure-separator-color)" />
    {/if}
    {#each pageTree.children as child, index (child.id ?? index)}
      <PageStructure pageTree={child} path={[...path, index]} />
    {/each}
  </Tree>
  </div>
{/if}

{#if pageTree?.type === "component" && isKnownComponent}
  <TreeItem
    hasChildren={!!childConfig}
    bind:expanded={
      () => (pageTree.id ? appState.isSectionExpanded(pageTree.id) : true),
      (open) => { if (pageTree.id) appState.setSectionExpanded(pageTree.id, open); }
    }
    data-tree-item-path={path.join(",")}
    highlighted={isHovered}
    onpointerover={handlePointerOver}
    onpointerout={handlePointerOut}
  >
    {#snippet text()}
      <PageStructureItem
        label={pageTree.meta.label}
        icon={componentIcons[pageTree.name]}
        onclick={editProperties}
        draggable={!viewOnly}
        actions={viewOnly ? undefined : sectionActions}
        menu={viewOnly ? undefined : sectionMenu}
      />
    {/snippet}

    {#if childConfig && pageTree.children?.length}
      {#each pageTree.children as child, index (child.id ?? index)}
        <PageStructure pageTree={child} path={[...path, index]} />
      {/each}
    {/if}

    {#if childConfig && !viewOnly}
      {#if childConfig.options.length === 1}
        {@render addAction(childConfig.label, () => addChild(childConfig.options[0]))}
      {:else}
        {@render addAction(childConfig.label, () => {})}
        <AddChildMenu options={childConfig.options} anchor={addChildButtonRef} onselect={addChild} />
      {/if}
    {/if}
  </TreeItem>
{/if}

<style>
  /* ── Variables ── */
  :root {
    --app-page-structure-separator-color: #e3e5e8;
  }

  .app-page-structure__add-button {
    --app-page-structure-add-color: #2a508f;
  }

  /* ── Elements ── */
  .app-page-structure__add-button {
    flex-grow: 1;
    background-color: transparent;
    border: none;
    text-align: start;
    padding: 0;
    margin: 0;
    cursor: pointer;
    width: 100%;
    display: inline-flex;
    align-items: center;
    gap: 0.5ch;
    letter-spacing: 0.04em;
    font-weight: 500;
    height: 2.5rem;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    color: var(--app-page-structure-add-color);
  }

  .app-page-structure__keep {
    display: inline-flex;
  }
</style>
